package com.lifeos.shared.domain

import kotlinx.serialization.Serializable

@Serializable
data class ParsedRecord(
    val type: String, // "BILL", "SUBSCRIPTION", "DOCUMENT"
    val title: String,
    val amount: Double? = null,
    val dueDate: String? = null,
    val category: String = "OTHER"
)

object SmartParser {
    private val amountRegex = Regex("""(?:₹|INR|Rs\.?)\s*([0-9,]+(?:\.[0-9]{1,2})?)""", RegexOption.IGNORE_CASE)
    private val dateRegex = Regex("""(\d{4}-\d{2}-\d{2}|\d{2}/\d{2}/\d{4})""")

    fun parseText(raw: String): ParsedRecord {
        val text = raw.trim()
        val amountMatch = amountRegex.find(text)
        val amount = amountMatch?.groupValues?.get(1)?.replace(",", "")?.toDoubleOrNull()
        val dateMatch = dateRegex.find(text)
        val date = dateMatch?.groupValues?.get(1)

        val lower = text.lowercase()
        return when {
            lower.contains("netflix") || lower.contains("spotify") || lower.contains("prime") || lower.contains("icloud") || lower.contains("subscription") -> {
                val title = when {
                    lower.contains("netflix") -> "Netflix"
                    lower.contains("spotify") -> "Spotify"
                    lower.contains("prime") -> "Amazon Prime"
                    lower.contains("icloud") -> "iCloud"
                    else -> text.lines().firstOrNull()?.take(30) ?: "Subscription"
                }
                ParsedRecord("SUBSCRIPTION", title, amount, date, "ENTERTAINMENT")
            }
            lower.contains("electricity") || lower.contains("bill") || lower.contains("airtel") || lower.contains("jio") || lower.contains("maintenance") || amount != null -> {
                val title = when {
                    lower.contains("electricity") -> "Electricity Bill"
                    lower.contains("airtel") -> "Airtel Bill"
                    lower.contains("jio") -> "Jio Bill"
                    lower.contains("maintenance") -> "Society Maintenance"
                    else -> text.lines().firstOrNull()?.take(30) ?: "Utility Bill"
                }
                ParsedRecord("BILL", title, amount, date, "UTILITIES")
            }
            else -> {
                val title = text.lines().firstOrNull()?.take(40) ?: "Scanned Document"
                ParsedRecord("DOCUMENT", title, null, date, "OTHER")
            }
        }
    }

    fun nextCycleDate(currentDate: String, frequency: String?): String {
        val parts = currentDate.split("-")
        if (parts.size != 3) return currentDate
        val y = parts[0].toIntOrNull() ?: return currentDate
        val m = parts[1].toIntOrNull() ?: return currentDate
        val d = parts[2].toIntOrNull() ?: return currentDate
        return when (frequency?.uppercase()) {
            "YEARLY" -> "${y + 1}-${m.toString().padStart(2, '0')}-${d.toString().padStart(2, '0')}"
            else -> {
                val nextM = if (m == 12) 1 else m + 1
                val nextY = if (m == 12) y + 1 else y
                "$nextY-${nextM.toString().padStart(2, '0')}-${d.toString().padStart(2, '0')}"
            }
        }
    }
}
