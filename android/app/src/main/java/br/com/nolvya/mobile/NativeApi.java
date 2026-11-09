package br.com.nolvya.mobile;

import android.content.Context;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import org.json.*;
import java.net.*;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import javax.crypto.*;
import javax.crypto.spec.GCMParameterSpec;

/** HTTPS JSON client; never renders remote HTML or stores the user's password. */
final class NativeApi {
    static final String ORIGIN = "https://nolvyaone.com.br";
    private final Context context;
    private final java.net.CookieManager cookies = new java.net.CookieManager(null, CookiePolicy.ACCEPT_ORIGINAL_SERVER);
    NativeApi(Context context) { this.context = context; restore(); }
    static final class Failure extends Exception {
        final int status;
        Failure(int status, String message) { super(message); this.status = status; }
    }
    JSONObject request(String path, JSONObject body) throws Exception {
        URL url = new URL(ORIGIN + path);
        HttpURLConnection connection = (HttpURLConnection)url.openConnection();
        connection.setInstanceFollowRedirects(false);
        connection.setConnectTimeout(15000);
        connection.setReadTimeout(30000);
        connection.setRequestProperty("Accept", "application/json");
        connection.setRequestProperty("User-Agent", "NolvyaOneAndroid/2.0");
        for (java.util.Map.Entry<String, java.util.List<String>> e : cookies.get(url.toURI(), java.util.Collections.emptyMap()).entrySet())
            connection.setRequestProperty(e.getKey(), String.join("; ", e.getValue()));
        try {
            if (body != null) {
                connection.setRequestMethod("POST");
                connection.setDoOutput(true);
                connection.setRequestProperty("Content-Type", "application/json; charset=utf-8");
                try (OutputStream out = connection.getOutputStream()) { out.write(body.toString().getBytes(StandardCharsets.UTF_8)); }
            }
            int status = connection.getResponseCode();
            cookies.put(url.toURI(), connection.getHeaderFields());
            InputStream stream = status < 400 ? connection.getInputStream() : connection.getErrorStream();
            ByteArrayOutputStream bytes = new ByteArrayOutputStream();
            if (stream != null) try (InputStream in = stream) {
                byte[] buffer = new byte[8192]; int count;
                while ((count = in.read(buffer)) != -1) {
                    if (bytes.size() + count > 12 * 1024 * 1024) throw new IOException("Workspace excede o limite de leitura.");
                    bytes.write(buffer, 0, count);
                }
            }
            JSONObject result;
            try { result = new JSONObject(bytes.toString("UTF-8")); }
            catch (JSONException e) { throw new Failure(status, status == 404 ? "A conexão com o aplicativo ainda não está disponível no servidor." : "O servidor não respondeu como esperado. Tente novamente."); }
            if (status >= 300) throw new Failure(status, result.optString("message", result.optString("error", "Não foi possível concluir a operação.")));
            persist();
            return result;
        } finally { connection.disconnect(); }
    }
    void clear() {
        cookies.getCookieStore().removeAll();
        context.getSharedPreferences("session", 0).edit().clear().apply();
    }
    private javax.crypto.SecretKey key() throws Exception {
        KeyStore store = KeyStore.getInstance("AndroidKeyStore"); store.load(null);
        if (!store.containsAlias("nolvya_session")) {
            KeyGenerator gen = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore");
            gen.init(new KeyGenParameterSpec.Builder("nolvya_session", KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).build());
            gen.generateKey();
        }
        return ((KeyStore.SecretKeyEntry)store.getEntry("nolvya_session", null)).getSecretKey();
    }
    private void persist() {
        try {
            JSONArray list = new JSONArray();
            for (HttpCookie c : cookies.getCookieStore().getCookies()) {
                if (c.hasExpired()) continue;
                JSONObject o = new JSONObject();
                o.put("name", c.getName()); o.put("value", c.getValue()); o.put("path", c.getPath() == null ? "/" : c.getPath());
                list.put(o);
            }
            JSONObject data = new JSONObject(); data.put("cookies", list); data.put("saved", System.currentTimeMillis());
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding"); cipher.init(Cipher.ENCRYPT_MODE, key());
            String encoded = Base64.encodeToString(cipher.getIV(), Base64.NO_WRAP) + ":" + Base64.encodeToString(cipher.doFinal(data.toString().getBytes(StandardCharsets.UTF_8)), Base64.NO_WRAP);
            context.getSharedPreferences("session", 0).edit().putString("encrypted", encoded).apply();
        } catch (Exception ignored) { /* session remains available in memory */ }
    }
    private void restore() {
        try {
            String encoded = context.getSharedPreferences("session", 0).getString("encrypted", "");
            if (encoded.isEmpty()) return;
            String[] pair = encoded.split(":");
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.DECRYPT_MODE, key(), new GCMParameterSpec(128, Base64.decode(pair[0], Base64.NO_WRAP)));
            JSONObject data = new JSONObject(new String(cipher.doFinal(Base64.decode(pair[1], Base64.NO_WRAP)), StandardCharsets.UTF_8));
            if (System.currentTimeMillis() - data.getLong("saved") > 86400000L) { clear(); return; }
            JSONArray list = data.getJSONArray("cookies");
            for (int i=0; i<list.length(); i++) {
                JSONObject o = list.getJSONObject(i); HttpCookie cookie = new HttpCookie(o.getString("name"), o.getString("value"));
                cookie.setPath(o.getString("path")); cookie.setSecure(true);
                cookies.getCookieStore().add(URI.create(ORIGIN), cookie);
            }
        } catch (Exception e) { clear(); }
    }
}
