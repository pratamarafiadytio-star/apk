package id.daysheet.nadi

import android.app.Activity
import android.hardware.biometrics.BiometricManager
import android.hardware.biometrics.BiometricPrompt
import android.os.Build
import android.os.CancellationSignal
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import io.flutter.plugin.common.MethodChannel
import java.security.KeyStore
import java.util.concurrent.Executors
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey

// Device-local opt-in. Changing PIN or enrolling a new biometric requires pairing again.
internal class BiometricUnlock(private val activity: Activity) {
    private val prefs = activity.getSharedPreferences("nadi_biometric", Activity.MODE_PRIVATE)
    private val worker = Executors.newSingleThreadExecutor()
    private val alias = "nadi_app_unlock"
    private var current: CancellationSignal? = null

    fun cancel() { current?.cancel() }
    fun dispose() { cancel(); worker.shutdown() }

    private fun prepare(enabling: Boolean): Cipher {
        val key = if (enabling) {
            val spec = KeyGenParameterSpec.Builder(alias, KeyProperties.PURPOSE_ENCRYPT)
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                .setUserAuthenticationRequired(true)
                .setInvalidatedByBiometricEnrollment(true)
            if (Build.VERSION.SDK_INT >= 30) {
                spec.setUserAuthenticationParameters(0, KeyProperties.AUTH_BIOMETRIC_STRONG)
            }
            KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore")
                .apply { init(spec.build()) }.generateKey()
        } else {
            val store = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }
            store.getKey(alias, null) as SecretKey
        }
        return Cipher.getInstance("AES/GCM/NoPadding").apply { init(Cipher.ENCRYPT_MODE, key) }
    }

    fun request(mode: String, salt: String, english: Boolean, reply: MethodChannel.Result) {
        if (mode == "status") {
            reply.success(prefs.getString("binding", ""))
            return
        }
        if (mode == "disable") {
            cancel()
            prefs.edit().remove("binding").apply()
            worker.execute {
                runCatching { KeyStore.getInstance("AndroidKeyStore").apply { load(null) }.deleteEntry(alias) }
            }
            reply.success("ok")
            return
        }
        val enabling = mode == "enable"
        if (current != null || !salt.matches(Regex("[0-9a-f]{32}")) ||
            (!enabling && (mode != "unlock" || prefs.getString("binding", "") != salt))) {
            reply.success("unavailable")
            return
        }
        val signal = CancellationSignal()
        current = signal
        fun finish(status: String) {
            if (current !== signal) return
            current = null
            reply.success(if (signal.isCanceled) "cancel" else status)
        }
        val manager = activity.getSystemService(BiometricManager::class.java)
        val ready = if (Build.VERSION.SDK_INT >= 30)
            manager.canAuthenticate(BiometricManager.Authenticators.BIOMETRIC_STRONG)
        else @Suppress("DEPRECATION") manager.canAuthenticate()
        if (ready != BiometricManager.BIOMETRIC_SUCCESS) {
            finish(if (ready == BiometricManager.BIOMETRIC_ERROR_NONE_ENROLLED) "enroll" else "unavailable")
            return
        }
        if (enabling) prefs.edit().remove("binding").apply()
        worker.execute {
            val cipher = runCatching { prepare(enabling) }.getOrNull()
            activity.runOnUiThread {
                if (cipher == null || signal.isCanceled || activity.isFinishing || activity.isDestroyed) {
                    finish("unavailable")
                    return@runOnUiThread
                }
                val prompt = BiometricPrompt.Builder(activity)
                    .setTitle(if (english) "Verify your identity" else "Verifikasi identitas")
                    .setSubtitle(if (enabling) (if (english) "Enable biometric unlock for Nadi" else "Aktifkan biometrik untuk Nadi")
                        else (if (english) "Unlock Nadi" else "Buka Nadi"))
                    .setNegativeButton(if (english) "Cancel" else "Batal", activity.mainExecutor) { _, _ -> finish("cancel") }
                if (Build.VERSION.SDK_INT >= 30)
                    prompt.setAllowedAuthenticators(BiometricManager.Authenticators.BIOMETRIC_STRONG)
                val callback = object : BiometricPrompt.AuthenticationCallback() {
                    override fun onAuthenticationError(code: Int, message: CharSequence) {
                        finish(if (code == BiometricPrompt.BIOMETRIC_ERROR_USER_CANCELED ||
                            code == BiometricPrompt.BIOMETRIC_ERROR_CANCELED) "cancel" else "unavailable")
                    }
                    override fun onAuthenticationSucceeded(result: BiometricPrompt.AuthenticationResult) {
                        if (signal.isCanceled || current !== signal) { finish("cancel"); return }
                        val verified = runCatching {
                            result.cryptoObject?.cipher?.doFinal(salt.toByteArray()) != null
                        }.getOrDefault(false)
                        if (verified && enabling) prefs.edit().putString("binding", salt).apply()
                        finish(if (verified) "ok" else "unavailable")
                    }
                }
                runCatching {
                    prompt.build().authenticate(BiometricPrompt.CryptoObject(cipher), signal, activity.mainExecutor, callback)
                }.onFailure { finish("unavailable") }
            }
        }
    }
}
