package com.lifeos.shared.model

import kotlinx.serialization.Serializable

@Serializable
data class UserDto(
    val id: String,
    val name: String,
    val email: String
)

@Serializable
data class LoginRequest(
    val email: String,
    val password: String
)

@Serializable
data class AuthResponse(
    val user: UserDto? = null,
    val token: String? = null,
    val error: String? = null
)

@Serializable
data class HouseholdDto(
    val id: String,
    val name: String,
    val currency: String = "INR"
)

@Serializable
data class DashboardStatsDto(
    val totalDocuments: Int = 0,
    val upcomingRenewals: Int = 0,
    val upcomingBills: Int = 0,
    val activeSubscriptions: Int = 0,
    val activeWarranties: Int = 0,
    val pendingReminders: Int = 0
)

@Serializable
data class AttentionAlertDto(
    val id: String,
    val type: String,
    val title: String,
    val daysLeft: Int,
    val urgency: String,
    val href: String
)

@Serializable
data class DashboardResponse(
    val household: HouseholdDto? = null,
    val stats: DashboardStatsDto = DashboardStatsDto(),
    val attentionAlerts: List<AttentionAlertDto> = emptyList()
)

@Serializable
data class DocumentDto(
    val id: String,
    val name: String,
    val category: String,
    val issuer: String? = null,
    val expiryDate: String? = null,
    val notes: String? = null
)

@Serializable
data class DocumentsResponse(
    val documents: List<DocumentDto> = emptyList()
)

@Serializable
data class BillDto(
    val id: String,
    val title: String,
    val category: String,
    val amount: Double,
    val currency: String = "INR",
    val dueDate: String,
    val computedStatus: String = "PENDING"
)

@Serializable
data class BillsResponse(
    val bills: List<BillDto> = emptyList(),
    val monthlyTotal: Double = 0.0
)

@Serializable
data class SubscriptionDto(
    val id: String,
    val serviceName: String,
    val category: String,
    val amount: Double,
    val currency: String = "INR",
    val billingCycle: String = "MONTHLY",
    val nextBillingDate: String,
    val status: String = "ACTIVE"
)

@Serializable
data class SubscriptionsResponse(
    val subscriptions: List<SubscriptionDto> = emptyList(),
    val monthlyTotal: Double = 0.0,
    val annualTotal: Double = 0.0
)

@Serializable
data class ReminderDto(
    val id: String,
    val title: String,
    val dueDate: String,
    val offsetDays: Int = 0,
    val status: String = "PENDING"
)

@Serializable
data class RemindersResponse(
    val reminders: List<ReminderDto> = emptyList()
)
