package com.awab.games;

import android.Manifest;
import android.app.Activity;
import android.bluetooth.*;
import android.content.pm.PackageManager;
import android.media.*;
import android.os.Build;
import android.os.Bundle;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import org.json.JSONArray;
import org.json.JSONObject;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.concurrent.*;

public class MainActivity extends Activity {
    private static final UUID ID = UUID.fromString("7a1c9f30-4b52-4d8e-9a57-2f6d1c0b8e11");
    private static final int RATE = 8000;
    private WebView web;
    private BluetoothServerSocket server;
    private BluetoothSocket socket;
    private OutputStream out;
    private int generation;
    private volatile boolean recording;
    private AudioTrack track;
    private final ExecutorService sender = Executors.newSingleThreadExecutor();
    private final ExecutorService player = Executors.newSingleThreadExecutor();

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        web.getSettings().setJavaScriptEnabled(true);
        web.addJavascriptInterface(new Bridge(), "App");
        String html = asset("index.html").replace("/*MQTT*/", asset("mqtt.min.js")).replace("/*GAME*/", asset("game.js"));
        web.loadDataWithBaseURL("https://appassets.local/", html, "text/html", "utf-8", null);
        setContentView(web);
    }

    private String asset(String name) {
        try (InputStream in = getAssets().open(name)) {
            ByteArrayOutputStream b = new ByteArrayOutputStream();
            byte[] buf = new byte[8192];
            for (int n; (n = in.read(buf)) > 0; ) b.write(buf, 0, n);
            return b.toString("UTF-8");
        } catch (IOException e) {
            throw new RuntimeException(e);
        }
    }

    private void js(String fn, String... args) {
        StringBuilder s = new StringBuilder(fn).append('(');
        for (int i = 0; i < args.length; i++) s.append(i > 0 ? "," : "").append(JSONObject.quote(args[i]));
        String call = s.append(')').toString();
        runOnUiThread(() -> web.evaluateJavascript(call, null));
    }

    private boolean allowed(String permission) {
        if (checkSelfPermission(permission) == PackageManager.PERMISSION_GRANTED) return true;
        requestPermissions(new String[]{permission}, 1);
        return false;
    }

    private boolean btReady() {
        if (Build.VERSION.SDK_INT >= 31 && !allowed(Manifest.permission.BLUETOOTH_CONNECT)) {
            js("onBt", "error", "وافق على إذن البلوتوث وبعدين جرّب تاني");
            return false;
        }
        BluetoothAdapter a = BluetoothAdapter.getDefaultAdapter();
        if (a == null || !a.isEnabled()) {
            js("onBt", "error", "شغّل البلوتوث الأول");
            return false;
        }
        return true;
    }

    private synchronized void close() {
        generation++;
        try { if (server != null) server.close(); } catch (IOException ignored) {}
        try { if (socket != null) socket.close(); } catch (IOException ignored) {}
        server = null;
        socket = null;
        out = null;
    }

    private void connect(String address) {
        if (!btReady()) return;
        close();
        final int mine = generation;
        new Thread(() -> {
            try {
                BluetoothAdapter a = BluetoothAdapter.getDefaultAdapter();
                BluetoothSocket s;
                if (address == null) {
                    BluetoothServerSocket ss = a.listenUsingRfcommWithServiceRecord("XO", ID);
                    synchronized (this) {
                        if (mine != generation) { ss.close(); return; }
                        server = ss;
                    }
                    s = ss.accept();
                    ss.close();
                } else {
                    s = a.getRemoteDevice(address).createRfcommSocketToServiceRecord(ID);
                    synchronized (this) {
                        if (mine != generation) return;
                        socket = s;
                    }
                    s.connect();
                }
                synchronized (this) {
                    if (mine != generation) { s.close(); return; }
                    socket = s;
                    out = s.getOutputStream();
                }
                js("onBt", "open", "");
                BufferedReader in = new BufferedReader(new InputStreamReader(s.getInputStream(), StandardCharsets.UTF_8));
                for (String line; (line = in.readLine()) != null; )
                    if (mine == generation) js("onBt", "msg", line);
            } catch (IOException | SecurityException ignored) {
            }
            if (mine == generation) js("onBt", "closed", "");
        }).start();
    }

    class Bridge {
        @JavascriptInterface public void btHost() { connect(null); }
        @JavascriptInterface public void btJoin(String address) { connect(address); }
        @JavascriptInterface public void btClose() { close(); }

        @JavascriptInterface public String btList() {
            if (!btReady()) return "[]";
            JSONArray list = new JSONArray();
            try {
                for (BluetoothDevice d : BluetoothAdapter.getDefaultAdapter().getBondedDevices())
                    list.put(new JSONObject().put("name", String.valueOf(d.getName())).put("address", d.getAddress()));
            } catch (Exception ignored) {}
            return list.toString();
        }

        @JavascriptInterface public void btSend(String message) {
            sender.execute(() -> {
                OutputStream o = out;
                if (o == null) return;
                try {
                    o.write((message + "\n").getBytes(StandardCharsets.UTF_8));
                    o.flush();
                } catch (IOException ignored) {}
            });
        }

        @JavascriptInterface public boolean recStart() {
            if (!allowed(Manifest.permission.RECORD_AUDIO)) return false;
            if (recording) return true;
            recording = true;
            new Thread(() -> {
                int min = AudioRecord.getMinBufferSize(RATE, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT);
                AudioRecord r = new AudioRecord(MediaRecorder.AudioSource.VOICE_COMMUNICATION, RATE,
                        AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT, Math.max(min, 6400));
                try {
                    r.startRecording();
                    byte[] buf = new byte[3200];
                    while (recording) {
                        int n = r.read(buf, 0, buf.length);
                        if (n <= 0) break;
                        js("onAudio", Base64.encodeToString(buf, 0, n, Base64.NO_WRAP));
                    }
                } catch (IllegalStateException ignored) {
                } finally {
                    recording = false;
                    r.release();
                }
            }).start();
            return true;
        }

        @JavascriptInterface public void recStop() { recording = false; }

        @JavascriptInterface public void play(String data) {
            player.execute(() -> {
                try {
                    byte[] pcm = Base64.decode(data, Base64.NO_WRAP);
                    if (track == null) {
                        track = new AudioTrack(AudioManager.STREAM_MUSIC, RATE, AudioFormat.CHANNEL_OUT_MONO,
                                AudioFormat.ENCODING_PCM_16BIT, 6400, AudioTrack.MODE_STREAM);
                        track.play();
                    }
                    track.write(pcm, 0, pcm.length);
                } catch (IllegalArgumentException | IllegalStateException ignored) {}
            });
        }
    }

    @Override
    protected void onStop() {
        recording = false;
        super.onStop();
    }

    @Override
    protected void onDestroy() {
        close();
        super.onDestroy();
    }
}
