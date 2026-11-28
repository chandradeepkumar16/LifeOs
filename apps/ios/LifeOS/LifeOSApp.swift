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
    @State private var isLoggedIn = false
    @State private var email = "demo@lifeos.local"
    @State private var password = "Password123!"
    @State private var sampleText = "Electricity bill of ₹2,450 is due on 2027-02-10"
    @State private var parsedResult: ParsedRecord?

    var body: some View {
        if !isLoggedIn {
            VStack(spacing: 16) {
                Text("LifeOS").font(.largeTitle.bold())
                Text("Your entire life, organized.").foregroundColor(.secondary)
                TextField("Email", text: $email).textFieldStyle(.roundedBorder)
                SecureField("Password", text: $password).textFieldStyle(.roundedBorder)
                Button("Sign In") { isLoggedIn = true }
                    .buttonStyle(.borderedProminent)
            }
            .padding()
        } else {
            TabView {
                DashboardView()
                    .tabItem { Label("Home", systemImage: "house.fill") }
                AutoTrackView(sampleText: $sampleText, parsedResult: $parsedResult)
                    .tabItem { Label("Auto-Track", systemImage: "bolt.fill") }
            }
        }
    }
}

struct DashboardView: View {
    var body: some View {
        NavigationView {
            List {
                Section("Financial Overview") {
                    VStack(alignment: .leading, spacing: 8) {
                        Text("Bills: ₹8,949 • Subscriptions: ₹1,172/mo").font(.subheadline)
                        ProgressView(value: 0.72) {
                            Text("Monthly Budget Used")
                        }
                    }
                    .padding(.vertical, 4)
                }
                Section("Quick Stats") {
                    Label("Documents: 3", systemImage: "doc.text")
                    Label("Upcoming Bills: 2", systemImage: "indianrupeesign.circle")
                    Label("Active Subscriptions: 4", systemImage: "repeat")
                    Label("Pending Reminders: 4", systemImage: "bell")
                }
            }
            .navigationTitle("LifeOS")
        }
    }
}

struct AutoTrackView: View {
    @Binding var sampleText: String
    @Binding var parsedResult: ParsedRecord?

    var body: some View {
        NavigationView {
            Form {
                Section("Smart Parser (KMP Shared)") {
                    TextField("Paste SMS or Receipt text", text: $sampleText)
                    Button("Parse Record") {
                        parsedResult = SmartParser.shared.parseText(raw: sampleText)
                    }
                }
                if let res = parsedResult {
                    Section("Detected") {
                        Text("Type: \(res.type)")
                        Text("Title: \(res.title)")
                        if let amt = res.amount { Text("Amount: ₹\(amt.doubleValue, specifier: "%.0f")") }
                    }
                }
            }
            .navigationTitle("Auto-Track")
        }
    }
}
