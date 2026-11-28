package com.lifeos.android.data

import android.content.Context
import androidx.room.*
import androidx.sqlite.db.SupportSQLiteDatabase
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch

@Database(
    entities = [
        UserEntity::class,
        HouseholdEntity::class,
        DocumentEntity::class,
        BillEntity::class,
        SubscriptionEntity::class,
        ReminderEntity::class,
        AssetEntity::class,
        WarrantyEntity::class,
        FamilyMemberEntity::class
    ],
    version = 1,
    exportSchema = false
)
abstract class AppDatabase : RoomDatabase() {
    abstract fun userDao(): UserDao
    abstract fun householdDao(): HouseholdDao
    abstract fun documentDao(): DocumentDao
    abstract fun billDao(): BillDao
    abstract fun subscriptionDao(): SubscriptionDao
    abstract fun reminderDao(): ReminderDao
    abstract fun assetDao(): AssetDao
    abstract fun warrantyDao(): WarrantyDao
    abstract fun familyMemberDao(): FamilyMemberDao

    companion object {
        @Volatile
        private var INSTANCE: AppDatabase? = null

        fun getInstance(context: Context): AppDatabase {
            return INSTANCE ?: synchronized(this) {
                val instance = Room.databaseBuilder(
                    context.applicationContext,
                    AppDatabase::class.java,
                    "lifeos.db"
                )
                    .addCallback(SeedCallback())
                    .build()
                INSTANCE = instance
                instance
            }
        }
    }
}

private class SeedCallback : RoomDatabase.Callback() {
    override fun onCreate(db: SupportSQLiteDatabase) {
        super.onCreate(db)
        CoroutineScope(Dispatchers.IO).launch {
            seedDatabase(db)
        }
    }
}

private fun seedDatabase(db: SupportSQLiteDatabase) {
    val uid = "user-demo-001"
    val hid = "household-001"

    // User: demo@lifeos.local / Password123!  (plain comparison for offline demo)
    db.execSQL("INSERT INTO users (id, name, email, passwordHash, householdId) VALUES ('$uid', 'Rahul Sharma', 'demo@lifeos.local', 'Password123!', '$hid')")
    db.execSQL("INSERT INTO households (id, name, currency) VALUES ('$hid', 'Sharma Family', 'INR')")

    // Family members
    db.execSQL("INSERT INTO family_members (id, name, role, email, householdId) VALUES ('fm-001', 'Rahul Sharma', 'ADMIN', 'demo@lifeos.local', '$hid')")
    db.execSQL("INSERT INTO family_members (id, name, role, email, householdId) VALUES ('fm-002', 'Priya Sharma', 'MEMBER', 'priya@lifeos.local', '$hid')")
    db.execSQL("INSERT INTO family_members (id, name, role, email, householdId) VALUES ('fm-003', 'Aarav Sharma', 'MEMBER', NULL, '$hid')")

    // Documents
    db.execSQL("INSERT INTO documents (id, name, category, issuer, expiryDate, notes, userId, createdAt) VALUES ('doc-001', 'Passport - Rahul', 'IDENTITY', 'Govt of India', '2032-06-15', 'File No. K1234567', '$uid', ${System.currentTimeMillis()})")
    db.execSQL("INSERT INTO documents (id, name, category, issuer, expiryDate, notes, userId, createdAt) VALUES ('doc-002', 'Aadhaar Card', 'IDENTITY', 'UIDAI', NULL, '1234-5678-9012', '$uid', ${System.currentTimeMillis()})")
    db.execSQL("INSERT INTO documents (id, name, category, issuer, expiryDate, notes, userId, createdAt) VALUES ('doc-003', 'Health Insurance Policy', 'INSURANCE', 'Star Health', '2027-03-01', 'Family floater 10L', '$uid', ${System.currentTimeMillis()})")

    // Bills
    db.execSQL("INSERT INTO bills (id, title, category, amount, currency, dueDate, status, recurring, frequency, userId, createdAt) VALUES ('bill-001', 'Electricity Bill', 'UTILITIES', 2450.0, 'INR', '2027-01-05', 'PENDING', 1, 'MONTHLY', '$uid', ${System.currentTimeMillis()})")
    db.execSQL("INSERT INTO bills (id, title, category, amount, currency, dueDate, status, recurring, frequency, userId, createdAt) VALUES ('bill-002', 'Internet - Airtel', 'UTILITIES', 999.0, 'INR', '2027-01-10', 'PENDING', 1, 'MONTHLY', '$uid', ${System.currentTimeMillis()})")
    db.execSQL("INSERT INTO bills (id, title, category, amount, currency, dueDate, status, recurring, frequency, userId, createdAt) VALUES ('bill-003', 'Society Maintenance', 'HOUSING', 5500.0, 'INR', '2027-01-01', 'PAID', 1, 'MONTHLY', '$uid', ${System.currentTimeMillis()})")

    // Subscriptions
    db.execSQL("INSERT INTO subscriptions (id, serviceName, category, amount, currency, billingCycle, nextBillingDate, status, userId, createdAt) VALUES ('sub-001', 'Netflix Premium', 'ENTERTAINMENT', 649.0, 'INR', 'MONTHLY', '2027-01-15', 'ACTIVE', '$uid', ${System.currentTimeMillis()})")
    db.execSQL("INSERT INTO subscriptions (id, serviceName, category, amount, currency, billingCycle, nextBillingDate, status, userId, createdAt) VALUES ('sub-002', 'Spotify Family', 'ENTERTAINMENT', 179.0, 'INR', 'MONTHLY', '2027-01-20', 'ACTIVE', '$uid', ${System.currentTimeMillis()})")
    db.execSQL("INSERT INTO subscriptions (id, serviceName, category, amount, currency, billingCycle, nextBillingDate, status, userId, createdAt) VALUES ('sub-003', 'iCloud 200GB', 'CLOUD_STORAGE', 219.0, 'INR', 'MONTHLY', '2027-01-12', 'ACTIVE', '$uid', ${System.currentTimeMillis()})")
    db.execSQL("INSERT INTO subscriptions (id, serviceName, category, amount, currency, billingCycle, nextBillingDate, status, userId, createdAt) VALUES ('sub-004', 'Amazon Prime', 'SHOPPING', 1499.0, 'INR', 'YEARLY', '2027-08-01', 'ACTIVE', '$uid', ${System.currentTimeMillis()})")

    // Reminders
    db.execSQL("INSERT INTO reminders (id, title, dueDate, offsetDays, status, userId, createdAt) VALUES ('rem-001', 'Renew Health Insurance', '2027-02-15', 30, 'PENDING', '$uid', ${System.currentTimeMillis()})")
    db.execSQL("INSERT INTO reminders (id, title, dueDate, offsetDays, status, userId, createdAt) VALUES ('rem-002', 'Car Service Due', '2027-01-20', 7, 'PENDING', '$uid', ${System.currentTimeMillis()})")
    db.execSQL("INSERT INTO reminders (id, title, dueDate, offsetDays, status, userId, createdAt) VALUES ('rem-003', 'File Income Tax Return', '2027-07-31', 60, 'PENDING', '$uid', ${System.currentTimeMillis()})")
    db.execSQL("INSERT INTO reminders (id, title, dueDate, offsetDays, status, userId, createdAt) VALUES ('rem-004', 'Passport Renewal', '2032-05-15', 90, 'PENDING', '$uid', ${System.currentTimeMillis()})")

    // Assets
    db.execSQL("INSERT INTO assets (id, name, category, purchaseDate, purchasePrice, currentValue, currency, location, notes, userId, createdAt) VALUES ('asset-001', 'Honda City 2023', 'VEHICLE', '2023-03-10', 1250000.0, 1050000.0, 'INR', 'Home Parking', 'Reg: MH-01-AB-1234', '$uid', ${System.currentTimeMillis()})")
    db.execSQL("INSERT INTO assets (id, name, category, purchaseDate, purchasePrice, currentValue, currency, location, notes, userId, createdAt) VALUES ('asset-002', 'MacBook Pro 14\" M3', 'ELECTRONICS', '2024-01-15', 199900.0, 165000.0, 'INR', 'Home Office', 'AppleCare until Jan 2027', '$uid', ${System.currentTimeMillis()})")
    db.execSQL("INSERT INTO assets (id, name, category, purchaseDate, purchasePrice, currentValue, currency, location, notes, userId, createdAt) VALUES ('asset-003', 'Gold Chain 22K', 'JEWELRY', '2020-11-14', 85000.0, 142000.0, 'INR', 'Bank Locker', '15 grams', '$uid', ${System.currentTimeMillis()})")

    // Warranties
    db.execSQL("INSERT INTO warranties (id, productName, brand, purchaseDate, expiryDate, notes, userId, createdAt) VALUES ('war-001', 'MacBook Pro 14\" M3', 'Apple', '2024-01-15', '2027-01-15', 'AppleCare+', '$uid', ${System.currentTimeMillis()})")
    db.execSQL("INSERT INTO warranties (id, productName, brand, purchaseDate, expiryDate, notes, userId, createdAt) VALUES ('war-002', 'Samsung 55\" QLED TV', 'Samsung', '2023-10-20', '2026-10-20', 'Extended warranty purchased', '$uid', ${System.currentTimeMillis()})")
    db.execSQL("INSERT INTO warranties (id, productName, brand, purchaseDate, expiryDate, notes, userId, createdAt) VALUES ('war-003', 'Dyson V15 Vacuum', 'Dyson', '2024-06-01', '2026-06-01', '2 year standard warranty', '$uid', ${System.currentTimeMillis()})")
}
