package com.lifeos.android.data

import androidx.room.*

@Entity(tableName = "users")
data class UserEntity(
    @PrimaryKey val id: String,
    val name: String,
    val email: String,
    val passwordHash: String,
    val householdId: String? = null
)

@Entity(tableName = "households")
data class HouseholdEntity(
    @PrimaryKey val id: String,
    val name: String,
    val currency: String = "INR"
)

@Entity(tableName = "documents")
data class DocumentEntity(
    @PrimaryKey val id: String,
    val name: String,
    val category: String,
    val issuer: String? = null,
    val expiryDate: String? = null,
    val notes: String? = null,
    val filePath: String? = null,
    val userId: String,
    val createdAt: Long = System.currentTimeMillis()
)

@Entity(tableName = "bills")
data class BillEntity(
    @PrimaryKey val id: String,
    val title: String,
    val category: String,
    val amount: Double,
    val currency: String = "INR",
    val dueDate: String,
    val status: String = "PENDING",
    val recurring: Boolean = false,
    val frequency: String? = null,
    val userId: String,
    val createdAt: Long = System.currentTimeMillis()
)

@Entity(tableName = "subscriptions")
data class SubscriptionEntity(
    @PrimaryKey val id: String,
    val serviceName: String,
    val category: String,
    val amount: Double,
    val currency: String = "INR",
    val billingCycle: String = "MONTHLY",
    val nextBillingDate: String,
    val status: String = "ACTIVE",
    val userId: String,
    val createdAt: Long = System.currentTimeMillis()
)

@Entity(tableName = "reminders")
data class ReminderEntity(
    @PrimaryKey val id: String,
    val title: String,
    val dueDate: String,
    val offsetDays: Int = 7,
    val status: String = "PENDING",
    val userId: String,
    val createdAt: Long = System.currentTimeMillis()
)

@Entity(tableName = "assets")
data class AssetEntity(
    @PrimaryKey val id: String,
    val name: String,
    val category: String,
    val purchaseDate: String? = null,
    val purchasePrice: Double = 0.0,
    val currentValue: Double = 0.0,
    val currency: String = "INR",
    val location: String? = null,
    val notes: String? = null,
    val userId: String,
    val createdAt: Long = System.currentTimeMillis()
)

@Entity(tableName = "warranties")
data class WarrantyEntity(
    @PrimaryKey val id: String,
    val productName: String,
    val brand: String? = null,
    val purchaseDate: String,
    val expiryDate: String,
    val receiptPath: String? = null,
    val notes: String? = null,
    val userId: String,
    val createdAt: Long = System.currentTimeMillis()
)

@Entity(tableName = "family_members")
data class FamilyMemberEntity(
    @PrimaryKey val id: String,
    val name: String,
    val role: String = "MEMBER",
    val email: String? = null,
    val householdId: String
)
