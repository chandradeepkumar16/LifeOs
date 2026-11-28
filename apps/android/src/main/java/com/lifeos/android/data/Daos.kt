package com.lifeos.android.data

import androidx.room.*
import kotlinx.coroutines.flow.Flow

@Dao
interface UserDao {
    @Query("SELECT * FROM users WHERE email = :email AND passwordHash = :hash LIMIT 1")
    suspend fun login(email: String, hash: String): UserEntity?

    @Query("SELECT * FROM users WHERE id = :id")
    suspend fun getById(id: String): UserEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insert(user: UserEntity)
}

@Dao
interface HouseholdDao {
    @Query("SELECT * FROM households WHERE id = :id")
    suspend fun getById(id: String): HouseholdEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insert(household: HouseholdEntity)
}

@Dao
interface DocumentDao {
    @Query("SELECT * FROM documents WHERE userId = :userId ORDER BY createdAt DESC")
    fun getAllFlow(userId: String): Flow<List<DocumentEntity>>

    @Query("SELECT * FROM documents WHERE userId = :userId ORDER BY createdAt DESC")
    suspend fun getAll(userId: String): List<DocumentEntity>

    @Query("SELECT COUNT(*) FROM documents WHERE userId = :userId")
    suspend fun count(userId: String): Int

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insert(doc: DocumentEntity)

    @Delete
    suspend fun delete(doc: DocumentEntity)

    @Query("SELECT * FROM documents WHERE userId = :userId AND (name LIKE '%' || :q || '%' OR category LIKE '%' || :q || '%' OR issuer LIKE '%' || :q || '%')")
    suspend fun search(userId: String, q: String): List<DocumentEntity>
}

@Dao
interface BillDao {
    @Query("SELECT * FROM bills WHERE userId = :userId ORDER BY dueDate ASC")
    fun getAllFlow(userId: String): Flow<List<BillEntity>>

    @Query("SELECT * FROM bills WHERE userId = :userId ORDER BY dueDate ASC")
    suspend fun getAll(userId: String): List<BillEntity>

    @Query("SELECT COUNT(*) FROM bills WHERE userId = :userId AND status != 'PAID'")
    suspend fun countPending(userId: String): Int

    @Query("UPDATE bills SET status = 'PAID' WHERE id = :id")
    suspend fun markPaid(id: String)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insert(bill: BillEntity)

    @Delete
    suspend fun delete(bill: BillEntity)

    @Query("SELECT * FROM bills WHERE userId = :userId AND (title LIKE '%' || :q || '%' OR category LIKE '%' || :q || '%')")
    suspend fun search(userId: String, q: String): List<BillEntity>
}

@Dao
interface SubscriptionDao {
    @Query("SELECT * FROM subscriptions WHERE userId = :userId ORDER BY nextBillingDate ASC")
    fun getAllFlow(userId: String): Flow<List<SubscriptionEntity>>

    @Query("SELECT * FROM subscriptions WHERE userId = :userId ORDER BY nextBillingDate ASC")
    suspend fun getAll(userId: String): List<SubscriptionEntity>

    @Query("SELECT COUNT(*) FROM subscriptions WHERE userId = :userId AND status = 'ACTIVE'")
    suspend fun countActive(userId: String): Int

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insert(sub: SubscriptionEntity)

    @Update
    suspend fun update(sub: SubscriptionEntity)

    @Delete
    suspend fun delete(sub: SubscriptionEntity)

    @Query("SELECT * FROM subscriptions WHERE userId = :userId AND (serviceName LIKE '%' || :q || '%' OR category LIKE '%' || :q || '%')")
    suspend fun search(userId: String, q: String): List<SubscriptionEntity>
}

@Dao
interface ReminderDao {
    @Query("SELECT * FROM reminders WHERE userId = :userId ORDER BY dueDate ASC")
    fun getAllFlow(userId: String): Flow<List<ReminderEntity>>

    @Query("SELECT * FROM reminders WHERE userId = :userId ORDER BY dueDate ASC")
    suspend fun getAll(userId: String): List<ReminderEntity>

    @Query("SELECT COUNT(*) FROM reminders WHERE userId = :userId AND status = 'PENDING'")
    suspend fun countPending(userId: String): Int

    @Query("UPDATE reminders SET status = :status WHERE id = :id")
    suspend fun updateStatus(id: String, status: String)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insert(reminder: ReminderEntity)

    @Delete
    suspend fun delete(reminder: ReminderEntity)

    @Query("SELECT * FROM reminders WHERE userId = :userId AND title LIKE '%' || :q || '%'")
    suspend fun search(userId: String, q: String): List<ReminderEntity>
}

@Dao
interface AssetDao {
    @Query("SELECT * FROM assets WHERE userId = :userId ORDER BY createdAt DESC")
    fun getAllFlow(userId: String): Flow<List<AssetEntity>>

    @Query("SELECT * FROM assets WHERE userId = :userId ORDER BY createdAt DESC")
    suspend fun getAll(userId: String): List<AssetEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insert(asset: AssetEntity)

    @Delete
    suspend fun delete(asset: AssetEntity)

    @Query("SELECT * FROM assets WHERE userId = :userId AND (name LIKE '%' || :q || '%' OR category LIKE '%' || :q || '%')")
    suspend fun search(userId: String, q: String): List<AssetEntity>
}

@Dao
interface WarrantyDao {
    @Query("SELECT * FROM warranties WHERE userId = :userId ORDER BY expiryDate ASC")
    fun getAllFlow(userId: String): Flow<List<WarrantyEntity>>

    @Query("SELECT * FROM warranties WHERE userId = :userId ORDER BY expiryDate ASC")
    suspend fun getAll(userId: String): List<WarrantyEntity>

    @Query("SELECT COUNT(*) FROM warranties WHERE userId = :userId")
    suspend fun count(userId: String): Int

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insert(warranty: WarrantyEntity)

    @Delete
    suspend fun delete(warranty: WarrantyEntity)

    @Query("SELECT * FROM warranties WHERE userId = :userId AND (productName LIKE '%' || :q || '%' OR brand LIKE '%' || :q || '%')")
    suspend fun search(userId: String, q: String): List<WarrantyEntity>
}

@Dao
interface FamilyMemberDao {
    @Query("SELECT * FROM family_members WHERE householdId = :householdId")
    fun getAllFlow(householdId: String): Flow<List<FamilyMemberEntity>>

    @Query("SELECT * FROM family_members WHERE householdId = :householdId")
    suspend fun getAll(householdId: String): List<FamilyMemberEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insert(member: FamilyMemberEntity)

    @Delete
    suspend fun delete(member: FamilyMemberEntity)
}
