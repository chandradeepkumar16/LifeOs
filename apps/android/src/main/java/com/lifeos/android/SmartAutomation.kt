package com.lifeos.android

import android.content.Context
import android.net.Uri
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.latin.TextRecognizerOptions
import com.lifeos.shared.domain.ParsedRecord
import com.lifeos.shared.domain.SmartParser

object OcrHelper {
    fun scanUri(context: Context, uri: Uri, onResult: (String) -> Unit, onError: (String) -> Unit) {
        try {
            val image = InputImage.fromFilePath(context, uri)
            val recognizer = TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS)
            recognizer.process(image)
                .addOnSuccessListener { visionText -> onResult(visionText.text) }
                .addOnFailureListener { e -> onError(e.message ?: "OCR failed") }
        } catch (e: Exception) {
            onError(e.message ?: "Failed to load image")
        }
    }

    fun parse(text: String): ParsedRecord = SmartParser.parseText(text)
}

class LifeOsNotificationListener : NotificationListenerService() {
    override fun onNotificationPosted(sbn: StatusBarNotification?) {
        val extras = sbn?.notification?.extras ?: return
        val title = extras.getString("android.title") ?: ""
        val text = extras.getCharSequence("android.text")?.toString() ?: ""
        val combined = "$title $text"
        if (combined.contains("₹") || combined.contains("INR") || combined.contains("bill", ignoreCase = true)) {
            val prefs = applicationContext.getSharedPreferences("lifeos", 0)
            if (prefs.getBoolean("auto_track_notifications", false)) {
                prefs.edit().putString("last_auto_detected", combined.take(200)).apply()
            }
        }
    }
}
