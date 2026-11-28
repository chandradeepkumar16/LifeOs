package com.lifeos.shared.domain

import com.lifeos.shared.model.SubscriptionDto

object LifeOsCalculations {
    fun monthlyEquivalent(amount: Double, billingCycle: String): Double = when (billingCycle.uppercase()) {
        "WEEKLY" -> amount * 4.33
        "QUARTERLY" -> amount / 3.0
        "YEARLY" -> amount / 12.0
        else -> amount
    }

    fun totalMonthlySubscriptions(subs: List<SubscriptionDto>): Double =
        subs.filter { it.status == "ACTIVE" }
            .sumOf { monthlyEquivalent(it.amount, it.billingCycle) }

    fun isValidEmail(email: String): Boolean =
        email.contains("@") && email.contains(".") && email.length >= 5
}
