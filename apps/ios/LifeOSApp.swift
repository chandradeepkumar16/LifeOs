import SwiftUI
import LifeOSShared

@main
struct LifeOSApp: App {
    var body: some Scene {
        WindowGroup {
            ContentView()
        }
    }
}

struct ContentView: View {
    @State private var email = "demo@lifeos.local"
    @State private var password = "Password123!"
    @State private var isLoggedIn = false
    @State private var statusMessage = ""
    private let api = LifeOsApi(baseUrl: "http://localhost:3000", client: HttpClientFactoryKt.createLifeOsHttpClient())

    var body: some View {
        NavigationStack {
            if !isLoggedIn {
                VStack(spacing: 16) {
                    Text("LifeOS").font(.largeTitle.bold())
                    TextField("Email", text: $email)
                        .textFieldStyle(.roundedBorder)
                        .autocapitalization(.none)
                    SecureField("Password", text: $password)
                        .textFieldStyle(.roundedBorder)
                    Button("Sign In") {
                        Task {
                            do {
                                let res = try await api.login(email: email, password: password)
                                if res.user != nil {
                                    isLoggedIn = true
                                } else {
                                    statusMessage = res.error ?? "Login failed"
                                }
                            } catch {
                                statusMessage = error.localizedDescription
                            }
                        }
                    }
                    .buttonStyle(.borderedProminent)
                    if !statusMessage.isEmpty {
                        Text(statusMessage).foregroundColor(.red).font(.caption)
                    }
                }
                .padding()
            } else {
                Text("Welcome to LifeOS (iOS + KMP Shared)")
                    .navigationTitle("Dashboard")
            }
        }
    }
}
