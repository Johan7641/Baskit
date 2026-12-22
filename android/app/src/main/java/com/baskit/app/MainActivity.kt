package com.baskit.app

import android.Manifest
import android.annotation.SuppressLint
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.OnBackPressedCallback
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat

class MainActivity : AppCompatActivity() {

    private lateinit var webView: WebView

    private val requestNotificationPermission =
        registerForActivityResult(ActivityResultContracts.RequestPermission()) { _ -> }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        enableEdgeToEdge()
        super.onCreate(savedInstanceState)

        webView = WebView(this)
        setContentView(webView)

        ViewCompat.setOnApplyWindowInsetsListener(webView) { view, insets ->
            val systemBars = insets.getInsets(WindowInsetsCompat.Type.systemBars())
            view.setPadding(systemBars.left, systemBars.top, systemBars.right, systemBars.bottom)
            insets
        }

        requestNotificationsIfNeeded()

        with(webView.settings) {
            javaScriptEnabled = true
            domStorageEnabled = true
            databaseEnabled = true
            cacheMode = WebSettings.LOAD_DEFAULT
            mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
            userAgentString = "$userAgentString BaskitAndroid/1.0"
        }

        webView.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(
                view: WebView?,
                request: WebResourceRequest?
            ): Boolean {
                val uri = request?.url ?: return false
                val scheme = uri.scheme.orEmpty()
                val host = uri.host.orEmpty()

                // One-tap store deep-link handoff: baskit://open-store?pkg=...&deepLink=...&web=...&play=...
                if (scheme == "baskit" && host == "open-store") {
                    openDeliveryStore(uri)
                    return true
                }

                if (host == "wa.me" || scheme == "whatsapp") {
                    val shareText = uri.getQueryParameter("text").orEmpty()
                    val shareIntent = Intent(Intent.ACTION_SEND).apply {
                        type = "text/plain"
                        putExtra(Intent.EXTRA_TEXT, shareText)
                        setPackage("com.whatsapp")
                    }
                    runCatching { startActivity(shareIntent) }
                        .onFailure {
                            startActivity(
                                Intent.createChooser(
                                    Intent(Intent.ACTION_SEND).apply {
                                        type = "text/plain"
                                        putExtra(Intent.EXTRA_TEXT, shareText)
                                    },
                                    getString(R.string.share_grocery_list)
                                )
                            )
                        }
                    return true
                }

                if (host.endsWith("play.google.com")) {
                    startActivity(Intent(Intent.ACTION_VIEW, uri))
                    return true
                }

                val appHost = Uri.parse(BuildConfig.BASKIT_WEB_URL).host
                if (host.isNotEmpty() && host != appHost && !host.endsWith("firebaseapp.com") && !host.endsWith("google.com")) {
                    startActivity(Intent(Intent.ACTION_VIEW, uri))
                    return true
                }
                return false
            }
        }

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (webView.canGoBack()) {
                    webView.goBack()
                } else {
                    finish()
                }
            }
        })

        if (savedInstanceState != null) {
            webView.restoreState(savedInstanceState)
        } else {
            webView.loadUrl(BuildConfig.BASKIT_WEB_URL)
        }
    }

    private fun openDeliveryStore(uri: Uri) {
        val packageName = uri.getQueryParameter("pkg").orEmpty()
        val deepLink = uri.getQueryParameter("deepLink").orEmpty()
        val webFallback = uri.getQueryParameter("web").orEmpty()
        val playFallback = uri.getQueryParameter("play").orEmpty()

        // 1. If the delivery app is installed, launch directly inside the app via deep-link Intent
        if (packageName.isNotEmpty() && isPackageInstalled(packageName)) {
            if (deepLink.isNotEmpty()) {
                val deepIntent = Intent(Intent.ACTION_VIEW, Uri.parse(deepLink)).apply {
                    setPackage(packageName)
                }
                if (deepIntent.resolveActivity(packageManager) != null) {
                    runCatching {
                        startActivity(deepIntent)
                        return
                    }
                }
            }
            packageManager.getLaunchIntentForPackage(packageName)?.let { launchIntent ->
                runCatching {
                    startActivity(launchIntent)
                    return
                }
            }
        }

        // 2. Gracefully fall back to the mobile web URL
        if (webFallback.isNotEmpty()) {
            val webIntent = Intent(Intent.ACTION_VIEW, Uri.parse(webFallback))
            if (webIntent.resolveActivity(packageManager) != null) {
                runCatching {
                    startActivity(webIntent)
                    return
                }
            }
        }

        // 3. Final fallback: open the Play Store listing
        if (playFallback.isNotEmpty()) {
            runCatching { startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(playFallback))) }
        }
    }

    @Suppress("DEPRECATION")
    private fun isPackageInstalled(pkg: String): Boolean {
        return try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                packageManager.getPackageInfo(pkg, PackageManager.PackageInfoFlags.of(0))
            } else {
                packageManager.getPackageInfo(pkg, 0)
            }
            true
        } catch (_: PackageManager.NameNotFoundException) {
            false
        }
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        webView.saveState(outState)
    }

    private fun requestNotificationsIfNeeded() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            val granted = ContextCompat.checkSelfPermission(
                this,
                Manifest.permission.POST_NOTIFICATIONS
            ) == PackageManager.PERMISSION_GRANTED
            if (!granted) {
                requestNotificationPermission.launch(Manifest.permission.POST_NOTIFICATIONS)
            }
        }
    }
}
