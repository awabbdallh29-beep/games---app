package com.awab.games;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.ActivityInfo;
import android.net.Uri;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.view.View;
import android.media.audiofx.AcousticEchoCanceler;
import android.bluetooth.*;
import android.content.pm.PackageManager;
import android.media.*;
import android.hardware.*;
import android.view.Surface;
import android.os.Build;
import android.os.Bundle;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.RenderProcessGoneDetail;
import android.widget.TextView;
import android.view.Gravity;
import org.json.JSONArray;
import org.json.JSONObject;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.concurrent.*;

public class MainActivity extends Activity {
    private static final UUID ID = UUID.fromString("7a1c9f30-4b52-4d8e-9a57-2f6d1c0b8e11");
    private static final int RATE = 8000;
    private static final String PAGE = "https://appassets.local/index.html";
    private WebView web;
    private BluetoothServerSocket server;
    private BluetoothSocket socket;
    private OutputStream out;
    private int generation;
    private static final int CHUNK = 480; // 60 ms
    private volatile boolean recording;
    private volatile int recorder;
    private boolean playing;
    private ValueCallback<Uri[]> picker;
    private SoundPool sounds;
    private SensorManager sensors;
    private volatile boolean tilting;
    private long tiltSent;
    // steering by turning the phone like a wheel: the angle of gravity on the screen
    private final SensorEventListener tiltListener = new SensorEventListener() {
        @Override public void onSensorChanged(SensorEvent e) {
            long now = System.currentTimeMillis();
            if (now - tiltSent < 33) return;
            tiltSent = now;
            float x = e.values[0], y = e.values[1];
            int turn = getWindowManager().getDefaultDisplay().getRotation();
            float sx = turn == Surface.ROTATION_90 ? -y : turn == Surface.ROTATION_270 ? y : turn == Surface.ROTATION_180 ? -x : x;
            float sy = turn == Surface.ROTATION_90 ? x : turn == Surface.ROTATION_270 ? -x : turn == Surface.ROTATION_180 ? -y : y;
            double deg = Math.hypot(sx, sy) > 3 ? Math.toDegrees(Math.atan2(-sx, sy)) : -sx / 9.8 * 57;
            web.evaluateJavascript("window.onTilt&&onTilt(" + Math.round(deg * 10) / 10.0 + ")", null);
        }
        @Override public void onAccuracyChanged(Sensor s, int accuracy) {}
    };

    private void listenTilt(boolean on) {
        if (sensors == null) sensors = (SensorManager) getSystemService(SENSOR_SERVICE);
        sensors.unregisterListener(tiltListener);
        Sensor g = sensors.getDefaultSensor(Sensor.TYPE_GRAVITY);
        if (g == null) g = sensors.getDefaultSensor(Sensor.TYPE_ACCELEROMETER);
        if (on && g != null) sensors.registerListener(tiltListener, g, SensorManager.SENSOR_DELAY_GAME);
    }
    private final Map<String, Integer> soundIds = new ConcurrentHashMap<>();
    private final Set<Integer> loaded = ConcurrentHashMap.newKeySet();
    private final Queue<byte[]> queue = new ConcurrentLinkedQueue<>();
    private final ExecutorService sender = Executors.newSingleThreadExecutor();

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);
        web.getSettings().setMediaPlaybackRequiresUserGesture(false);
        setVolumeControlStream(AudioManager.STREAM_MUSIC);
        web.addJavascriptInterface(new Bridge(), "App");
        // lets the page open the phone's files: a wallpaper or a sound
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> done, FileChooserParams params) {
                if (picker != null) picker.onReceiveValue(null);
                picker = done;
                try {
                    startActivityForResult(params.createIntent(), 7);
                } catch (Exception e) {
                    picker = null;
                    return false;
                }
                return true;
            }
        });
        sounds = new SoundPool.Builder().setMaxStreams(16).setAudioAttributes(new AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_GAME).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build()).build();
        sounds.setOnLoadCompleteListener((pool, id, status) -> { if (status == 0) loaded.add(id); });
        // the page is far too big to hand over as one string, so the WebView asks for it and we stream it
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                if (!PAGE.equals(request.getUrl().toString())) return null;
                return new WebResourceResponse("text/html", "utf-8", new ByteArrayInputStream(page().getBytes(StandardCharsets.UTF_8)));
            }
            @Override public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                TextView sorry = new TextView(MainActivity.this);
                sorry.setText("اللعبة وقفت لأن ذاكرة التلفون ما كفت.\nاقفل التطبيقات التانية وافتحها تاني.");
                sorry.setTextColor(0xFFFFFFFF);
                sorry.setTextSize(18);
                sorry.setGravity(Gravity.CENTER);
                sorry.setBackgroundColor(0xFF0E0A26);
                setContentView(sorry);
                return true;
            }
        });
        web.loadUrl(PAGE);
        web.setBackgroundColor(0xFF0E0A26);
        getWindow().setStatusBarColor(0xFF0E0A26);
        getWindow().setNavigationBarColor(0xFF0B0820);
        setContentView(web);
    }

    private String page() {
        return asset("index.html").replace("/*MQTT*/", asset("mqtt.min.js")).replace("/*GAME*/", asset("game.js")).replace("/*RUN*/", asset("run.js"))
                .replace("/*CLEAVER*/", Base64.encodeToString(bytes("cleaver.bin"), Base64.NO_WRAP))
                .replace("/*BLADE*/", Base64.encodeToString(bytes("blade.bin"), Base64.NO_WRAP))
                .replace("/*PALADIN*/", Base64.encodeToString(bytes("paladin.bin"), Base64.NO_WRAP))
                .replace("/*FROST*/", Base64.encodeToString(bytes("frost.bin"), Base64.NO_WRAP))
                .replace("/*ORCS*/", Base64.encodeToString(bytes("orc_small.bin"), Base64.NO_WRAP))
                .replace("/*ORCB*/", Base64.encodeToString(bytes("orc_big.bin"), Base64.NO_WRAP))
                .replace("/*RACE*/", asset("race.js"))
                .replace("/*SOCCER*/", asset("soccer.js"))
                .replace("/*STADIUM*/", asset("stadium.json"))
                .replace("/*CLUB*/", asset("club.js"))
                .replace("/*KIT*/", asset("kit.json"))
                .replace("/*CART*/", Base64.encodeToString(bytes("car_traffic.bin"), Base64.NO_WRAP))
                .replace("/*CARV*/", Base64.encodeToString(bytes("car_velocity.bin"), Base64.NO_WRAP))
                .replace("/*CARA*/", Base64.encodeToString(bytes("car_apex.bin"), Base64.NO_WRAP))
                .replace("/*CARC*/", Base64.encodeToString(bytes("car_crimson.bin"), Base64.NO_WRAP))
                .replace("/*CARM*/", Base64.encodeToString(bytes("car_midnight.bin"), Base64.NO_WRAP))
                .replace("/*WORLD*/", asset("world.json"))
                .replace("/*DUBAI*/", asset("dubai.json"));
    }

    private String asset(String name) {
        return new String(bytes(name), StandardCharsets.UTF_8);
    }

    private byte[] bytes(String name) {
        try (InputStream in = getAssets().open(name)) {
            ByteArrayOutputStream b = new ByteArrayOutputStream();
            byte[] buf = new byte[8192];
            for (int n; (n = in.read(buf)) > 0; ) b.write(buf, 0, n);
            return b.toByteArray();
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

        @JavascriptInterface public void exit() { finish(); }

        @JavascriptInterface public void tilt(boolean on) {
            tilting = on;
            runOnUiThread(() -> listenTilt(on));
        }

        @JavascriptInterface public void fullscreen(boolean on) {
            runOnUiThread(() -> {
                setRequestedOrientation(on ? ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE
                        : ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED);
                getWindow().getDecorView().setSystemUiVisibility(on ? View.SYSTEM_UI_FLAG_FULLSCREEN
                        | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY : 0);
            });
        }

        @JavascriptInterface public void share(String text) {
            Intent i = new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text);
            startActivity(Intent.createChooser(i, "ابعت لصاحبك"));
        }

        // game sounds are made by the page as WAV files and played by Android itself
        @JavascriptInterface public void sndLoad(String name, String wav) {
            if (!name.matches("[a-z_]{1,32}") || soundIds.containsKey(name)) return;
            File f = new File(getCacheDir(), "snd_" + name + ".wav");
            try (OutputStream o = new FileOutputStream(f)) {
                o.write(Base64.decode(wav, Base64.NO_WRAP));
            } catch (IOException | IllegalArgumentException e) {
                return;
            }
            soundIds.put(name, sounds.load(f.getPath(), 1));
        }

        @JavascriptInterface public int sndPlay(String name, double volume, double rate, boolean loop) {
            Integer id = soundIds.get(name);
            if (id == null || !loaded.contains(id)) return 0;
            float v = (float) Math.max(0, Math.min(1, volume));
            return sounds.play(id, v, v, loop ? 2 : 1, loop ? -1 : 0, (float) Math.max(.5, Math.min(2, rate)));
        }

        @JavascriptInterface public void sndSet(int stream, double volume, double rate) {
            float v = (float) Math.max(0, Math.min(1, volume));
            sounds.setVolume(stream, v, v);
            sounds.setRate(stream, (float) Math.max(.5, Math.min(2, rate)));
        }

        @JavascriptInterface public void sndStop(int stream) { sounds.stop(stream); }

        @JavascriptInterface public boolean recStart() {
            if (!allowed(Manifest.permission.RECORD_AUDIO)) return false;
            if (recording) return true;
            recording = true;
            final int mine = ++recorder;
            new Thread(() -> {
                int min = AudioRecord.getMinBufferSize(RATE, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT);
                AudioRecord r = new AudioRecord(MediaRecorder.AudioSource.VOICE_COMMUNICATION, RATE,
                        AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT, Math.max(min, CHUNK * 4));
                AcousticEchoCanceler echo = null;
                try {
                    if (AcousticEchoCanceler.isAvailable()) {
                        echo = AcousticEchoCanceler.create(r.getAudioSessionId());
                        if (echo != null) echo.setEnabled(true);
                    }
                    r.startRecording();
                    short[] pcm = new short[CHUNK];
                    while (recording && mine == recorder) {
                        int n = r.read(pcm, 0, CHUNK);
                        if (n <= 0) break;
                        byte[] small = new byte[n];
                        for (int i = 0; i < n; i++) small[i] = encode(pcm[i]);
                        js("onAudio", Base64.encodeToString(small, Base64.NO_WRAP));
                    }
                } catch (IllegalStateException ignored) {
                } finally {
                    if (echo != null) echo.release();
                    r.release();
                }
            }).start();
            return true;
        }

        @JavascriptInterface public void recStop() { recording = false; }

        @JavascriptInterface public void play(String data) {
            try {
                queue.add(Base64.decode(data, Base64.NO_WRAP));
            } catch (IllegalArgumentException e) {
                return;
            }
            // drop old audio instead of falling behind
            while (queue.size() > 6) queue.poll();
            startPlayer();
        }
    }

    // G.711 mu-law: half the data of 16-bit sound
    private static byte encode(short sample) {
        int sign = sample < 0 ? 0x80 : 0;
        int v = Math.min(Math.abs((int) sample), 32635) + 132;
        int exp = 31 - Integer.numberOfLeadingZeros(v) - 7;
        return (byte) ~(sign | (exp << 4) | ((v >> (exp + 3)) & 0x0F));
    }

    private static short decode(byte b) {
        int u = ~b & 0xFF;
        int v = ((((u & 0x0F) << 3) + 132) << ((u >> 4) & 7)) - 132;
        return (short) ((u & 0x80) != 0 ? -v : v);
    }

    // Feeds the speaker without gaps (silence when nothing arrived), stops after 3s of quiet.
    private synchronized void startPlayer() {
        if (playing) return;
        playing = true;
        new Thread(() -> {
            int min = AudioTrack.getMinBufferSize(RATE, AudioFormat.CHANNEL_OUT_MONO, AudioFormat.ENCODING_PCM_16BIT);
            AudioTrack track = new AudioTrack(AudioManager.STREAM_MUSIC, RATE, AudioFormat.CHANNEL_OUT_MONO,
                    AudioFormat.ENCODING_PCM_16BIT, Math.max(min, CHUNK * 2), AudioTrack.MODE_STREAM);
            try {
                track.play();
                short[] silence = new short[CHUNK];
                for (int quiet = 0; quiet < 50; ) {
                    byte[] in = queue.poll();
                    short[] pcm = silence;
                    if (in == null) quiet++;
                    else {
                        quiet = 0;
                        pcm = new short[in.length];
                        for (int i = 0; i < in.length; i++) pcm[i] = decode(in[i]);
                    }
                    track.write(pcm, 0, pcm.length);
                }
            } catch (IllegalStateException ignored) {
            } finally {
                track.release();
                synchronized (this) { playing = false; }
            }
        }).start();
    }

    @Override
    protected void onActivityResult(int request, int result, Intent data) {
        if (request == 7 && picker != null) {
            picker.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result, data));
            picker = null;
        } else super.onActivityResult(request, result, data);
    }

    @Override
    public void onBackPressed() {
        js("appBack");
    }

    @Override
    protected void onStop() {
        recording = false;
        js("appHidden");
        if (tilting) listenTilt(false);
        sounds.autoPause();
        super.onStop();
    }

    @Override
    protected void onStart() {
        super.onStart();
        js("appShown");
        if (tilting) listenTilt(true);
        if (sounds != null) sounds.autoResume();
    }

    @Override
    protected void onDestroy() {
        close();
        sounds.release();
        super.onDestroy();
    }
}
