package com.lifeos.android

import android.app.Application
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import androidx.lifecycle.viewmodel.compose.viewModel
import com.lifeos.android.data.*
import com.lifeos.shared.domain.SmartParser
import kotlinx.coroutines.flow.*
import kotlinx.coroutines.launch
import java.util.UUID

// ─── ViewModel ──────────────────────────────────────────────────────

class LifeOsViewModel(app: Application) : AndroidViewModel(app) {
    private val db = AppDatabase.getInstance(app)
    private val prefs = app.getSharedPreferences("lifeos", 0)

    var isLoggedIn by mutableStateOf(false)
    var currentUser by mutableStateOf<UserEntity?>(null)
    var household by mutableStateOf<HouseholdEntity?>(null)
    var isLoading by mutableStateOf(false)
    var errorMessage by mutableStateOf<String?>(null)

    // Dashboard stats
    var docCount by mutableIntStateOf(0)
    var pendingBills by mutableIntStateOf(0)
    var activeSubs by mutableIntStateOf(0)
    var pendingReminders by mutableIntStateOf(0)
    var warrantyCount by mutableIntStateOf(0)

    // Lists
    var documents by mutableStateOf<List<DocumentEntity>>(emptyList())
    var bills by mutableStateOf<List<BillEntity>>(emptyList())
    var subscriptions by mutableStateOf<List<SubscriptionEntity>>(emptyList())
    var reminders by mutableStateOf<List<ReminderEntity>>(emptyList())
    var assets by mutableStateOf<List<AssetEntity>>(emptyList())
    var warranties by mutableStateOf<List<WarrantyEntity>>(emptyList())
    var familyMembers by mutableStateOf<List<FamilyMemberEntity>>(emptyList())
    var searchResults by mutableStateOf<List<SearchResult>>(emptyList())

    init {
        // Auto-login if previously logged in
        val savedId = prefs.getString("userId", null)
        if (savedId != null) {
            viewModelScope.launch {
                val user = db.userDao().getById(savedId)
                if (user != null) {
                    currentUser = user
                    isLoggedIn = true
                    loadAll()
                }
            }
        }
    }

    fun login(email: String, password: String) {
        viewModelScope.launch {
            isLoading = true; errorMessage = null
            val user = db.userDao().login(email.trim(), password)
            if (user != null) {
                currentUser = user
                prefs.edit().putString("userId", user.id).apply()
                isLoggedIn = true
                loadAll()
            } else {
                errorMessage = "Invalid email or password"
            }
            isLoading = false
        }
    }

    fun logout() {
        prefs.edit().remove("userId").apply()
        isLoggedIn = false
        currentUser = null
        household = null
    }

    fun loadAll() {
        val uid = currentUser?.id ?: return
        viewModelScope.launch {
            household = currentUser?.householdId?.let { db.householdDao().getById(it) }
            documents = db.documentDao().getAll(uid)
            bills = db.billDao().getAll(uid)
            subscriptions = db.subscriptionDao().getAll(uid)
            reminders = db.reminderDao().getAll(uid)
            assets = db.assetDao().getAll(uid)
            warranties = db.warrantyDao().getAll(uid)
            docCount = db.documentDao().count(uid)
            pendingBills = db.billDao().countPending(uid)
            activeSubs = db.subscriptionDao().countActive(uid)
            pendingReminders = db.reminderDao().countPending(uid)
            warrantyCount = db.warrantyDao().count(uid)
            household?.id?.let { familyMembers = db.familyMemberDao().getAll(it) }
        }
    }

    fun markBillPaid(id: String) {
        viewModelScope.launch {
            val bill = bills.find { it.id == id }
            db.billDao().markPaid(id)
            if (bill != null && bill.recurring) {
                val nextDate = SmartParser.nextCycleDate(bill.dueDate, bill.frequency)
                db.billDao().insert(
                    bill.copy(
                        id = UUID.randomUUID().toString(),
                        dueDate = nextDate,
                        status = "PENDING",
                        createdAt = System.currentTimeMillis()
                    )
                )
                db.reminderDao().insert(
                    ReminderEntity(
                        id = UUID.randomUUID().toString(),
                        title = "Pay ${bill.title}",
                        dueDate = nextDate,
                        offsetDays = 3,
                        userId = bill.userId
                    )
                )
            }
            loadAll()
        }
    }

    fun completeReminder(id: String) {
        viewModelScope.launch {
            db.reminderDao().updateStatus(id, "COMPLETED")
            loadAll()
        }
    }

    fun addDocument(name: String, category: String, issuer: String?, notes: String?) {
        val uid = currentUser?.id ?: return
        viewModelScope.launch {
            db.documentDao().insert(DocumentEntity(
                id = UUID.randomUUID().toString(), name = name, category = category,
                issuer = issuer, notes = notes, userId = uid
            ))
            loadAll()
        }
    }

    fun addBill(title: String, category: String, amount: Double, dueDate: String) {
        val uid = currentUser?.id ?: return
        viewModelScope.launch {
            db.billDao().insert(BillEntity(
                id = UUID.randomUUID().toString(), title = title, category = category,
                amount = amount, dueDate = dueDate, userId = uid
            ))
            loadAll()
        }
    }

    fun addSubscription(name: String, category: String, amount: Double, cycle: String, nextDate: String) {
        val uid = currentUser?.id ?: return
        viewModelScope.launch {
            db.subscriptionDao().insert(SubscriptionEntity(
                id = UUID.randomUUID().toString(), serviceName = name, category = category,
                amount = amount, billingCycle = cycle, nextBillingDate = nextDate, userId = uid
            ))
            loadAll()
        }
    }

    fun addReminder(title: String, dueDate: String, offsetDays: Int) {
        val uid = currentUser?.id ?: return
        viewModelScope.launch {
            db.reminderDao().insert(ReminderEntity(
                id = UUID.randomUUID().toString(), title = title,
                dueDate = dueDate, offsetDays = offsetDays, userId = uid
            ))
            loadAll()
        }
    }

    fun addAsset(name: String, category: String, price: Double, value: Double, location: String?) {
        val uid = currentUser?.id ?: return
        viewModelScope.launch {
            db.assetDao().insert(AssetEntity(
                id = UUID.randomUUID().toString(), name = name, category = category,
                purchasePrice = price, currentValue = value, location = location, userId = uid
            ))
            loadAll()
        }
    }

    fun addWarranty(product: String, brand: String?, purchaseDate: String, expiryDate: String) {
        val uid = currentUser?.id ?: return
        viewModelScope.launch {
            db.warrantyDao().insert(WarrantyEntity(
                id = UUID.randomUUID().toString(), productName = product, brand = brand,
                purchaseDate = purchaseDate, expiryDate = expiryDate, userId = uid
            ))
            loadAll()
        }
    }

    fun search(query: String) {
        val uid = currentUser?.id ?: return
        viewModelScope.launch {
            val results = mutableListOf<SearchResult>()
            db.documentDao().search(uid, query).forEach { results.add(SearchResult("Document", it.name, it.category)) }
            db.billDao().search(uid, query).forEach { results.add(SearchResult("Bill", it.title, "₹${it.amount}")) }
            db.subscriptionDao().search(uid, query).forEach { results.add(SearchResult("Subscription", it.serviceName, it.status)) }
            db.reminderDao().search(uid, query).forEach { results.add(SearchResult("Reminder", it.title, it.status)) }
            db.assetDao().search(uid, query).forEach { results.add(SearchResult("Asset", it.name, "₹${it.currentValue}")) }
            db.warrantyDao().search(uid, query).forEach { results.add(SearchResult("Warranty", it.productName, it.expiryDate)) }
            searchResults = results
        }
    }

    fun deleteDocument(doc: DocumentEntity) { viewModelScope.launch { db.documentDao().delete(doc); loadAll() } }
    fun deleteBill(bill: BillEntity) { viewModelScope.launch { db.billDao().delete(bill); loadAll() } }
    fun deleteSub(sub: SubscriptionEntity) { viewModelScope.launch { db.subscriptionDao().delete(sub); loadAll() } }
    fun deleteReminder(rem: ReminderEntity) { viewModelScope.launch { db.reminderDao().delete(rem); loadAll() } }
    fun deleteAsset(asset: AssetEntity) { viewModelScope.launch { db.assetDao().delete(asset); loadAll() } }
    fun deleteWarranty(w: WarrantyEntity) { viewModelScope.launch { db.warrantyDao().delete(w); loadAll() } }
}

data class SearchResult(val type: String, val title: String, val subtitle: String)

// ─── Activity ───────────────────────────────────────────────────────

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent { MaterialTheme { LifeOsRoot() } }
    }
}

// ─── Root ───────────────────────────────────────────────────────────

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun LifeOsRoot(vm: LifeOsViewModel = viewModel()) {
    if (!vm.isLoggedIn) { LoginScreen(vm); return }

    var selectedTab by remember { mutableIntStateOf(0) }
    val tabs = listOf("Home", "Docs", "Bills", "Subs", "More")

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("LifeOS", fontWeight = FontWeight.Bold) },
                actions = {
                    IconButton(onClick = { vm.loadAll() }) { Icon(Icons.Default.Refresh, "Refresh") }
                    IconButton(onClick = { vm.logout() }) { Icon(Icons.Default.ExitToApp, "Logout") }
                }
            )
        },
        bottomBar = {
            NavigationBar {
                val icons = listOf(Icons.Default.Home, Icons.Default.Description, Icons.Default.Receipt, Icons.Default.Repeat, Icons.Default.MoreHoriz)
                tabs.forEachIndexed { i, label ->
                    NavigationBarItem(
                        selected = selectedTab == i,
                        onClick = { selectedTab = i },
                        icon = { Icon(icons[i], label) },
                        label = { Text(label) }
                    )
                }
            }
        }
    ) { padding ->
        Box(Modifier.padding(padding).fillMaxSize()) {
            when (selectedTab) {
                0 -> DashboardTab(vm)
                1 -> DocumentsTab(vm)
                2 -> BillsTab(vm)
                3 -> SubscriptionsTab(vm)
                4 -> MoreTab(vm)
            }
        }
    }
}

// ─── Login ──────────────────────────────────────────────────────────

@Composable
fun LoginScreen(vm: LifeOsViewModel) {
    var email by remember { mutableStateOf("demo@lifeos.local") }
    var password by remember { mutableStateOf("Password123!") }
    Column(
        Modifier.fillMaxSize().padding(24.dp),
        verticalArrangement = Arrangement.Center,
        horizontalAlignment = Alignment.CenterHorizontally
    ) {
        Text("LifeOS", style = MaterialTheme.typography.headlineLarge, fontWeight = FontWeight.Bold)
        Text("Your entire life, organized.", style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
        Spacer(Modifier.height(32.dp))
        OutlinedTextField(email, { email = it }, label = { Text("Email") }, modifier = Modifier.fillMaxWidth(), singleLine = true)
        Spacer(Modifier.height(12.dp))
        OutlinedTextField(password, { password = it }, label = { Text("Password") }, visualTransformation = PasswordVisualTransformation(), modifier = Modifier.fillMaxWidth(), singleLine = true)
        Spacer(Modifier.height(16.dp))
        vm.errorMessage?.let { Text(it, color = MaterialTheme.colorScheme.error, style = MaterialTheme.typography.bodySmall); Spacer(Modifier.height(8.dp)) }
        Button(onClick = { vm.login(email, password) }, enabled = !vm.isLoading, modifier = Modifier.fillMaxWidth().height(48.dp)) {
            Text(if (vm.isLoading) "Signing in..." else "Sign In")
        }
        Spacer(Modifier.height(12.dp))
        Text("Offline mode • All data stored locally", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.outline)
    }
}

// ─── Dashboard ──────────────────────────────────────────────────────

@Composable
fun DashboardTab(vm: LifeOsViewModel) {
    LazyColumn(Modifier.fillMaxSize().padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        item {
            Text("Welcome, ${vm.currentUser?.name ?: ""}", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.SemiBold)
            vm.household?.let { Text(it.name, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.primary) }
        }
        item {
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                StatCard("📄 Docs", "${vm.docCount}", Modifier.weight(1f))
                StatCard("💰 Bills", "${vm.pendingBills}", Modifier.weight(1f))
                StatCard("🔄 Subs", "${vm.activeSubs}", Modifier.weight(1f))
            }
        }
        item {
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                StatCard("⏰ Reminders", "${vm.pendingReminders}", Modifier.weight(1f))
                StatCard("🛡️ Warranties", "${vm.warrantyCount}", Modifier.weight(1f))
                StatCard("🏠 Family", "${vm.familyMembers.size}", Modifier.weight(1f))
            }
        }
        item { SpendingVisualCard(vm) }
        // Upcoming bills
        val upcoming = vm.bills.filter { it.status != "PAID" }.take(3)
        if (upcoming.isNotEmpty()) {
            item { Text("Upcoming Bills", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold) }
            items(upcoming) { bill ->
                Card(Modifier.fillMaxWidth()) {
                    Row(Modifier.padding(12.dp).fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                        Column { Text(bill.title, fontWeight = FontWeight.Medium); Text("₹${bill.amount} • Due: ${bill.dueDate}", style = MaterialTheme.typography.bodySmall) }
                        TextButton(onClick = { vm.markBillPaid(bill.id) }) { Text("Pay") }
                    }
                }
            }
        }
        // Pending reminders
        val pending = vm.reminders.filter { it.status == "PENDING" }.take(3)
        if (pending.isNotEmpty()) {
            item { Text("Pending Reminders", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold) }
            items(pending) { rem ->
                Card(Modifier.fillMaxWidth()) {
                    Row(Modifier.padding(12.dp).fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                        Column { Text(rem.title, fontWeight = FontWeight.Medium); Text("Due: ${rem.dueDate} • ${rem.offsetDays}d notice", style = MaterialTheme.typography.bodySmall) }
                        TextButton(onClick = { vm.completeReminder(rem.id) }) { Text("Done") }
                    }
                }
            }
        }
    }
}

@Composable
fun StatCard(label: String, value: String, modifier: Modifier = Modifier) {
    Card(modifier) {
        Column(Modifier.padding(12.dp), horizontalAlignment = Alignment.CenterHorizontally) {
            Text(value, style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
            Text(label, style = MaterialTheme.typography.labelSmall)
        }
    }
}

@Composable
fun SpendingVisualCard(vm: LifeOsViewModel) {
    val billsTotal = vm.bills.sumOf { it.amount }.toFloat()
    val subsTotal = vm.subscriptions.filter { it.status == "ACTIVE" }.sumOf {
        if (it.billingCycle == "YEARLY") it.amount / 12 else it.amount
    }.toFloat()
    val total = (billsTotal + subsTotal).coerceAtLeast(1f)
    val billSweep = (billsTotal / total) * 360f
    val subSweep = 360f - billSweep
    val assetsTotal = vm.assets.sumOf { it.currentValue }

    Card(Modifier.fillMaxWidth()) {
        Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            Text("Financial Overview", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
            Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(16.dp)) {
                Canvas(modifier = Modifier.size(96.dp)) {
                    val stroke = Stroke(width = 22f, cap = StrokeCap.Butt)
                    drawArc(Color(0xFF4F46E5), -90f, billSweep, false, style = stroke, size = Size(size.width, size.height))
                    drawArc(Color(0xFF10B981), -90f + billSweep, subSweep, false, style = stroke, size = Size(size.width, size.height))
                }
                Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Text("🔵 Bills: ₹${"%.0f".format(billsTotal)}", style = MaterialTheme.typography.bodyMedium, fontWeight = FontWeight.Medium)
                    Text("🟢 Subscriptions: ₹${"%.0f".format(subsTotal)}/mo", style = MaterialTheme.typography.bodyMedium, fontWeight = FontWeight.Medium)
                    Text("💼 Assets Value: ₹${"%.0f".format(assetsTotal)}", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.primary)
                }
            }
        }
    }
}

// ─── Documents ──────────────────────────────────────────────────────

@Composable
fun DocumentsTab(vm: LifeOsViewModel) {
    val context = LocalContext.current
    var showAdd by remember { mutableStateOf(false) }
    var name by remember { mutableStateOf("") }
    var category by remember { mutableStateOf("IDENTITY") }
    var issuer by remember { mutableStateOf("") }
    var ocrStatus by remember { mutableStateOf<String?>(null) }

    val imagePicker = rememberLauncherForActivityResult(ActivityResultContracts.GetContent()) { uri ->
        if (uri != null) {
            ocrStatus = "Scanning..."
            OcrHelper.scanUri(context, uri, onResult = { rawText ->
                val parsed = OcrHelper.parse(rawText)
                name = parsed.title
                category = parsed.category
                showAdd = true
                ocrStatus = "Auto-filled from photo!"
            }, onError = { ocrStatus = "OCR error: $it" })
        }
    }

    LazyColumn(Modifier.fillMaxSize().padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
        item {
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                Text("Documents (${vm.documents.size})", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
                Row {
                    IconButton(onClick = { imagePicker.launch("image/*") }) { Icon(Icons.Default.CameraAlt, "Scan Photo") }
                    IconButton(onClick = { showAdd = !showAdd }) { Icon(if (showAdd) Icons.Default.Close else Icons.Default.Add, "Add") }
                }
            }
            ocrStatus?.let { Text(it, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.primary) }
        }
        if (showAdd) {
            item {
                Card(Modifier.fillMaxWidth()) {
                    Column(Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedTextField(name, { name = it }, label = { Text("Document Name") }, modifier = Modifier.fillMaxWidth(), singleLine = true)
                        OutlinedTextField(issuer, { issuer = it }, label = { Text("Issuer (optional)") }, modifier = Modifier.fillMaxWidth(), singleLine = true)
                        CategoryChips(category) { category = it }
                        Button(onClick = {
                            if (name.isNotBlank()) { vm.addDocument(name, category, issuer.ifBlank { null }, null); name = ""; issuer = ""; showAdd = false }
                        }, modifier = Modifier.fillMaxWidth()) { Text("Save Document") }
                    }
                }
            }
        }
        items(vm.documents) { doc ->
            SwipeableItem(onDelete = { vm.deleteDocument(doc) }) {
                Card(Modifier.fillMaxWidth()) {
                    Column(Modifier.padding(12.dp)) {
                        Text(doc.name, fontWeight = FontWeight.Medium)
                        Text("${doc.category} • ${doc.issuer ?: "Personal"}", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        doc.expiryDate?.let { Text("Expires: $it", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.error) }
                    }
                }
            }
        }
    }
}

@Composable
fun CategoryChips(selected: String, onSelect: (String) -> Unit) {
    val cats = listOf("IDENTITY", "INSURANCE", "FINANCE", "PROPERTY", "MEDICAL", "LEGAL", "OTHER")
    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(4.dp)) {
        cats.take(4).forEach { c ->
            FilterChip(selected = selected == c, onClick = { onSelect(c) }, label = { Text(c.take(4), style = MaterialTheme.typography.labelSmall) })
        }
    }
    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(4.dp)) {
        cats.drop(4).forEach { c ->
            FilterChip(selected = selected == c, onClick = { onSelect(c) }, label = { Text(c.take(5), style = MaterialTheme.typography.labelSmall) })
        }
    }
}

// ─── Bills ──────────────────────────────────────────────────────────

@Composable
fun BillsTab(vm: LifeOsViewModel) {
    var showAdd by remember { mutableStateOf(false) }
    var title by remember { mutableStateOf("") }
    var amount by remember { mutableStateOf("") }
    var dueDate by remember { mutableStateOf("2027-02-01") }

    LazyColumn(Modifier.fillMaxSize().padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
        item {
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                Text("Bills (${vm.bills.size})", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
                IconButton(onClick = { showAdd = !showAdd }) { Icon(if (showAdd) Icons.Default.Close else Icons.Default.Add, "Add") }
            }
        }
        if (showAdd) {
            item {
                Card(Modifier.fillMaxWidth()) {
                    Column(Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedTextField(title, { title = it }, label = { Text("Bill Title") }, modifier = Modifier.fillMaxWidth(), singleLine = true)
                        OutlinedTextField(amount, { amount = it }, label = { Text("Amount (₹)") }, modifier = Modifier.fillMaxWidth(), singleLine = true, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number))
                        OutlinedTextField(dueDate, { dueDate = it }, label = { Text("Due Date (YYYY-MM-DD)") }, modifier = Modifier.fillMaxWidth(), singleLine = true)
                        Button(onClick = {
                            val a = amount.toDoubleOrNull()
                            if (title.isNotBlank() && a != null) { vm.addBill(title, "UTILITIES", a, dueDate); title = ""; amount = ""; showAdd = false }
                        }, modifier = Modifier.fillMaxWidth()) { Text("Save Bill") }
                    }
                }
            }
        }
        items(vm.bills) { bill ->
            SwipeableItem(onDelete = { vm.deleteBill(bill) }) {
                Card(Modifier.fillMaxWidth()) {
                    Row(Modifier.padding(12.dp).fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                        Column(Modifier.weight(1f)) {
                            Text(bill.title, fontWeight = FontWeight.Medium)
                            Text("₹${bill.amount} • ${bill.dueDate}", style = MaterialTheme.typography.bodySmall)
                        }
                        if (bill.status != "PAID") {
                            AssistChip(onClick = { vm.markBillPaid(bill.id) }, label = { Text("Mark Paid") })
                        } else {
                            Text("✅ Paid", style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.primary)
                        }
                    }
                }
            }
        }
    }
}

// ─── Subscriptions ──────────────────────────────────────────────────

@Composable
fun SubscriptionsTab(vm: LifeOsViewModel) {
    var showAdd by remember { mutableStateOf(false) }
    var name by remember { mutableStateOf("") }
    var amount by remember { mutableStateOf("") }

    val monthlyTotal = vm.subscriptions.filter { it.status == "ACTIVE" }.sumOf {
        if (it.billingCycle == "YEARLY") it.amount / 12 else it.amount
    }

    LazyColumn(Modifier.fillMaxSize().padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
        item {
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                Column {
                    Text("Subscriptions (${vm.subscriptions.size})", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
                    Text("Monthly: ₹${"%.0f".format(monthlyTotal)}", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.primary)
                }
                IconButton(onClick = { showAdd = !showAdd }) { Icon(if (showAdd) Icons.Default.Close else Icons.Default.Add, "Add") }
            }
        }
        if (showAdd) {
            item {
                Card(Modifier.fillMaxWidth()) {
                    Column(Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedTextField(name, { name = it }, label = { Text("Service Name") }, modifier = Modifier.fillMaxWidth(), singleLine = true)
                        OutlinedTextField(amount, { amount = it }, label = { Text("Amount (₹)") }, modifier = Modifier.fillMaxWidth(), singleLine = true, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number))
                        Button(onClick = {
                            val a = amount.toDoubleOrNull()
                            if (name.isNotBlank() && a != null) { vm.addSubscription(name, "OTHER", a, "MONTHLY", "2027-02-01"); name = ""; amount = ""; showAdd = false }
                        }, modifier = Modifier.fillMaxWidth()) { Text("Save Subscription") }
                    }
                }
            }
        }
        items(vm.subscriptions) { sub ->
            SwipeableItem(onDelete = { vm.deleteSub(sub) }) {
                Card(Modifier.fillMaxWidth()) {
                    Column(Modifier.padding(12.dp)) {
                        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                            Text(sub.serviceName, fontWeight = FontWeight.Medium)
                            Text(sub.status, style = MaterialTheme.typography.labelSmall, color = if (sub.status == "ACTIVE") MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.error)
                        }
                        Text("₹${sub.amount} / ${sub.billingCycle} • Next: ${sub.nextBillingDate}", style = MaterialTheme.typography.bodySmall)
                    }
                }
            }
        }
    }
}

// ─── More Tab (Reminders, Assets, Warranties, Family, Search) ─────

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun MoreTab(vm: LifeOsViewModel) {
    var section by remember { mutableIntStateOf(0) }
    val sections = listOf("⏰ Reminders", "🏠 Assets", "🛡️ Warranties", "👨‍👩‍👧 Family", "🔍 Search", "⚡ Auto-Track")

    LazyColumn(Modifier.fillMaxSize().padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
        item {
            ScrollableTabRow(selectedTabIndex = section, edgePadding = 0.dp) {
                sections.forEachIndexed { i, s -> Tab(selected = section == i, onClick = { section = i }, text = { Text(s) }) }
            }
        }
        when (section) {
            0 -> remindersSection(vm, this)
            1 -> assetsSection(vm, this)
            2 -> warrantiesSection(vm, this)
            3 -> familySection(vm, this)
            4 -> searchSection(vm, this)
            5 -> autoTrackSection(vm, this)
        }
    }
}

private fun remindersSection(vm: LifeOsViewModel, scope: androidx.compose.foundation.lazy.LazyListScope) {
    scope.apply {
        item {
            var showAdd by remember { mutableStateOf(false) }
            var title by remember { mutableStateOf("") }
            var dueDate by remember { mutableStateOf("2027-03-01") }

            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                    Text("Reminders (${vm.reminders.size})", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
                    IconButton(onClick = { showAdd = !showAdd }) { Icon(if (showAdd) Icons.Default.Close else Icons.Default.Add, "Add") }
                }
                if (showAdd) {
                    Card(Modifier.fillMaxWidth()) {
                        Column(Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            OutlinedTextField(title, { title = it }, label = { Text("Reminder") }, modifier = Modifier.fillMaxWidth(), singleLine = true)
                            OutlinedTextField(dueDate, { dueDate = it }, label = { Text("Due (YYYY-MM-DD)") }, modifier = Modifier.fillMaxWidth(), singleLine = true)
                            Button(onClick = { if (title.isNotBlank()) { vm.addReminder(title, dueDate, 7); title = ""; showAdd = false } }, modifier = Modifier.fillMaxWidth()) { Text("Save") }
                        }
                    }
                }
            }
        }
        items(vm.reminders) { rem ->
            Card(Modifier.fillMaxWidth()) {
                Row(Modifier.padding(12.dp).fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                    Column(Modifier.weight(1f)) {
                        Text(rem.title, fontWeight = FontWeight.Medium)
                        Text("Due: ${rem.dueDate} • ${rem.offsetDays}d notice", style = MaterialTheme.typography.bodySmall)
                    }
                    if (rem.status == "PENDING") {
                        TextButton(onClick = { vm.completeReminder(rem.id) }) { Text("Done") }
                    } else {
                        Text("✅", style = MaterialTheme.typography.labelMedium)
                    }
                }
            }
        }
    }
}

private fun assetsSection(vm: LifeOsViewModel, scope: androidx.compose.foundation.lazy.LazyListScope) {
    scope.apply {
        item {
            var showAdd by remember { mutableStateOf(false) }
            var name by remember { mutableStateOf("") }
            var value by remember { mutableStateOf("") }

            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                    Text("Assets (${vm.assets.size})", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
                    IconButton(onClick = { showAdd = !showAdd }) { Icon(if (showAdd) Icons.Default.Close else Icons.Default.Add, "Add") }
                }
                if (showAdd) {
                    Card(Modifier.fillMaxWidth()) {
                        Column(Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            OutlinedTextField(name, { name = it }, label = { Text("Asset Name") }, modifier = Modifier.fillMaxWidth(), singleLine = true)
                            OutlinedTextField(value, { value = it }, label = { Text("Current Value (₹)") }, modifier = Modifier.fillMaxWidth(), singleLine = true, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number))
                            Button(onClick = {
                                val v = value.toDoubleOrNull()
                                if (name.isNotBlank() && v != null) { vm.addAsset(name, "OTHER", 0.0, v, null); name = ""; value = ""; showAdd = false }
                            }, modifier = Modifier.fillMaxWidth()) { Text("Save") }
                        }
                    }
                }
            }
        }
        items(vm.assets) { asset ->
            Card(Modifier.fillMaxWidth()) {
                Column(Modifier.padding(12.dp)) {
                    Text(asset.name, fontWeight = FontWeight.Medium)
                    Text("${asset.category} • ₹${"%.0f".format(asset.currentValue)}", style = MaterialTheme.typography.bodySmall)
                    asset.location?.let { Text("📍 $it", style = MaterialTheme.typography.bodySmall) }
                }
            }
        }
    }
}

private fun warrantiesSection(vm: LifeOsViewModel, scope: androidx.compose.foundation.lazy.LazyListScope) {
    scope.apply {
        item { Text("Warranties (${vm.warranties.size})", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold) }
        items(vm.warranties) { w ->
            Card(Modifier.fillMaxWidth()) {
                Column(Modifier.padding(12.dp)) {
                    Text(w.productName, fontWeight = FontWeight.Medium)
                    Text("${w.brand ?: "N/A"} • Until: ${w.expiryDate}", style = MaterialTheme.typography.bodySmall)
                    w.notes?.let { Text(it, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant) }
                }
            }
        }
    }
}

private fun familySection(vm: LifeOsViewModel, scope: androidx.compose.foundation.lazy.LazyListScope) {
    scope.apply {
        item {
            Text("${vm.household?.name ?: "Family"} (${vm.familyMembers.size} members)", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
        }
        items(vm.familyMembers) { m ->
            Card(Modifier.fillMaxWidth()) {
                Row(Modifier.padding(12.dp).fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                    Column {
                        Text(m.name, fontWeight = FontWeight.Medium)
                        Text(m.email ?: "No email", style = MaterialTheme.typography.bodySmall)
                    }
                    AssistChip(onClick = {}, label = { Text(m.role) })
                }
            }
        }
    }
}

private fun searchSection(vm: LifeOsViewModel, scope: androidx.compose.foundation.lazy.LazyListScope) {
    scope.apply {
        item {
            var query by remember { mutableStateOf("") }
            OutlinedTextField(
                query, { query = it; if (it.length >= 2) vm.search(it) },
                label = { Text("Search everything...") },
                modifier = Modifier.fillMaxWidth(),
                singleLine = true,
                leadingIcon = { Icon(Icons.Default.Search, "Search") }
            )
        }
        items(vm.searchResults) { r ->
            Card(Modifier.fillMaxWidth()) {
                Row(Modifier.padding(12.dp).fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                    Column {
                        Text(r.title, fontWeight = FontWeight.Medium)
                        Text(r.subtitle, style = MaterialTheme.typography.bodySmall)
                    }
                    AssistChip(onClick = {}, label = { Text(r.type) })
                }
            }
        }
        if (vm.searchResults.isEmpty()) {
            item { Text("Type to search across documents, bills, subscriptions, assets, and more.", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.outline) }
        }
    }
}

private fun autoTrackSection(vm: LifeOsViewModel, scope: androidx.compose.foundation.lazy.LazyListScope) {
    scope.apply {
        item {
            val context = LocalContext.current
            val prefs = remember { context.getSharedPreferences("lifeos", 0) }
            var enabled by remember { mutableStateOf(prefs.getBoolean("auto_track_notifications", false)) }
            var sampleSms by remember { mutableStateOf("Electricity bill of ₹2,450 is due on 2027-02-10") }
            var status by remember { mutableStateOf<String?>(null) }

            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text("Smart Auto-Track", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
                Card(Modifier.fillMaxWidth()) {
                    Row(Modifier.padding(12.dp).fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                        Column(Modifier.weight(1f)) {
                            Text("Notification Listener", fontWeight = FontWeight.Medium)
                            Text("Auto-detect bank/bill alerts", style = MaterialTheme.typography.bodySmall)
                        }
                        Switch(checked = enabled, onCheckedChange = {
                            enabled = it
                            prefs.edit().putBoolean("auto_track_notifications", it).apply()
                        })
                    }
                }
                OutlinedTextField(sampleSms, { sampleSms = it }, label = { Text("Paste SMS / Alert Text to Auto-Add") }, modifier = Modifier.fillMaxWidth())
                Button(onClick = {
                    val parsed = OcrHelper.parse(sampleSms)
                    when (parsed.type) {
                        "SUBSCRIPTION" -> vm.addSubscription(parsed.title, parsed.category, parsed.amount ?: 0.0, "MONTHLY", parsed.dueDate ?: "2027-02-01")
                        "BILL" -> vm.addBill(parsed.title, parsed.category, parsed.amount ?: 0.0, parsed.dueDate ?: "2027-02-01")
                        else -> vm.addDocument(parsed.title, parsed.category, null, sampleSms)
                    }
                    status = "Added ${parsed.type}: ${parsed.title}"
                }, modifier = Modifier.fillMaxWidth()) { Text("Parse & Save Record") }
                status?.let { Text(it, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.primary) }
            }
        }
    }
}

// ─── Swipeable Delete Wrapper ───────────────────────────────────────

@Composable
fun SwipeableItem(onDelete: () -> Unit, content: @Composable () -> Unit) {
    var showConfirm by remember { mutableStateOf(false) }
    if (showConfirm) {
        AlertDialog(
            onDismissRequest = { showConfirm = false },
            title = { Text("Delete?") },
            text = { Text("This action cannot be undone.") },
            confirmButton = { TextButton(onClick = { onDelete(); showConfirm = false }) { Text("Delete", color = MaterialTheme.colorScheme.error) } },
            dismissButton = { TextButton(onClick = { showConfirm = false }) { Text("Cancel") } }
        )
    }
    Box {
        content()
        // Long-press to delete
        IconButton(
            onClick = { showConfirm = true },
            modifier = Modifier.align(Alignment.TopEnd).size(32.dp)
        ) {
            Icon(Icons.Default.Delete, "Delete", tint = MaterialTheme.colorScheme.error.copy(alpha = 0.6f), modifier = Modifier.size(16.dp))
        }
    }
}
