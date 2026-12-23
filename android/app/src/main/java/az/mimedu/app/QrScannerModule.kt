package az.mimedu.app

import az.mimedu.app.specs.NativeQrScannerSpec
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.google.mlkit.vision.barcode.common.Barcode
import com.google.mlkit.vision.codescanner.GmsBarcodeScannerOptions
import com.google.mlkit.vision.codescanner.GmsBarcodeScanning

/** Skan ekranını Google Play xidmətləri göstərir: APK-da nə kamera, nə də ML modeli var. */
class QrScannerModule(reactContext: ReactApplicationContext) : NativeQrScannerSpec(reactContext) {

  override fun getName(): String = NAME

  override fun scan(promise: Promise) {
    val activity = reactApplicationContext.currentActivity
    if (activity == null) {
      promise.reject("no_activity", "Activity tapılmadı")
      return
    }
    val options =
        GmsBarcodeScannerOptions.Builder().setBarcodeFormats(Barcode.FORMAT_QR_CODE).build()
    activity.runOnUiThread {
      try {
        GmsBarcodeScanning.getClient(activity, options)
            .startScan()
            .addOnSuccessListener { barcode -> promise.resolve(barcode.rawValue) }
            .addOnCanceledListener { promise.resolve(null) }
            .addOnFailureListener { error -> promise.reject("scan_failed", error) }
      } catch (error: RuntimeException) {
        promise.reject("scan_failed", error)
      }
    }
  }

  companion object {
    const val NAME = "NativeQrScanner"
  }
}
