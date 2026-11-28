package com.lifeos.shared.network

import com.lifeos.shared.model.*
import io.ktor.client.HttpClient
import io.ktor.client.call.body
import io.ktor.client.request.*
import io.ktor.http.ContentType
import io.ktor.http.HttpHeaders
import io.ktor.http.contentType

class LifeOsApi(
    private val baseUrl: String,
    private val client: HttpClient = createLifeOsHttpClient()
) {
    private var authToken: String? = null

    fun setToken(token: String?) {
        authToken = token
    }

    suspend fun login(email: String, password: String): AuthResponse {
        val res: AuthResponse = client.post("$baseUrl/api/auth/login") {
            contentType(ContentType.Application.Json)
            setBody(LoginRequest(email, password))
        }.body()
        if (res.token != null) {
            authToken = res.token
        }
        return res
    }

    suspend fun getDashboard(): DashboardResponse =
        client.get("$baseUrl/api/dashboard") { applyAuth() }.body()

    suspend fun getDocuments(): DocumentsResponse =
        client.get("$baseUrl/api/documents") { applyAuth() }.body()

    suspend fun getBills(): BillsResponse =
        client.get("$baseUrl/api/bills") { applyAuth() }.body()

    suspend fun markBillPaid(billId: String) {
        client.post("$baseUrl/api/bills/$billId/pay") {
            applyAuth()
            contentType(ContentType.Application.Json)
            setBody("{}")
        }
    }

    suspend fun getSubscriptions(): SubscriptionsResponse =
        client.get("$baseUrl/api/subscriptions") { applyAuth() }.body()

    suspend fun getReminders(): RemindersResponse =
        client.get("$baseUrl/api/reminders") { applyAuth() }.body()

    private fun HttpRequestBuilder.applyAuth() {
        authToken?.let { header(HttpHeaders.Authorization, "Bearer $it") }
    }
}
