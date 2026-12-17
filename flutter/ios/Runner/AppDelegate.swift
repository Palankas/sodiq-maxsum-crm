import Flutter
import UIKit
import UniformTypeIdentifiers
import LocalAuthentication
import UserNotifications

@main
@objc class AppDelegate: FlutterAppDelegate, FlutterImplicitEngineDelegate, UIImagePickerControllerDelegate, UINavigationControllerDelegate {
  private var outFile: URL?
  private var pending: FlutterResult?
  override func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
    UNUserNotificationCenter.current().delegate = self
    return super.application(application, didFinishLaunchingWithOptions: launchOptions)
  }
  func didInitializeImplicitFlutterEngine(_ engineBridge: FlutterImplicitEngineBridge) {
    GeneratedPluginRegistrant.register(with: engineBridge.pluginRegistry)
    let card = FlutterMethodChannel(name:"sm/card",binaryMessenger:engineBridge.applicationRegistrar.messenger())
    card.setMethodCallHandler { [weak self] call, reply in
      guard let self = self else { reply(nil); return }
      if call.method == "dial", let digits = call.arguments as? String, digits.allSatisfy({$0.isNumber}), let url = URL(string:"tel:+"+digits) {
        UIApplication.shared.open(url); reply(nil); return
      }
      guard self.pending == nil, let root = UIApplication.shared.connectedScenes.compactMap({$0 as? UIWindowScene}).first(where:{$0.activationState == .foregroundActive})?.windows.first(where:{$0.isKeyWindow})?.rootViewController else {reply(nil);return}
      let picker: UIDocumentPickerViewController
      if call.method == "pick" {
        picker = UIDocumentPickerViewController(forOpeningContentTypes:[.jpeg,.png,.pdf],asCopy:false)
      } else if call.method == "export", let arg = call.arguments as? [String:Any], let bytes = arg["bytes"] as? FlutterStandardTypedData {
        let url = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString+".pdf")
        do {try bytes.data.write(to:url,options:[.atomic,.completeFileProtection])} catch {reply(FlutterError(code:"write",message:nil,details:nil));return}
        self.outFile = url
        picker = UIDocumentPickerViewController(forExporting:[url])
      } else { reply(FlutterMethodNotImplemented); return }
      self.pending=reply
      picker.delegate=self
      root.present(picker,animated:true)
    }
    let channel = FlutterMethodChannel(name: "sm/device", binaryMessenger: engineBridge.applicationRegistrar.messenger())
    channel.setMethodCallHandler { [weak self] call, reply in
      guard let self = self else { reply(nil); return }
      switch call.method {
      case "auth":
        let context = LAContext()
        guard context.canEvaluatePolicy(.deviceOwnerAuthenticationWithBiometrics, error: nil) else { reply(false); return }
        context.evaluatePolicy(.deviceOwnerAuthenticationWithBiometrics, localizedReason: "Sodiq Maxsum seansini ochish") { ok, _ in
          DispatchQueue.main.async { reply(ok) }
        }
      case "web":
        guard let address = call.arguments as? String, let url = URL(string: address), url.scheme == "https" else { reply(nil); return }
        UIApplication.shared.open(url); reply(nil)
      case "camera":
        guard self.pending == nil, UIImagePickerController.isSourceTypeAvailable(.camera),
              let root = UIApplication.shared.connectedScenes.compactMap({ $0 as? UIWindowScene }).first(where: { $0.activationState == .foregroundActive })?.windows.first(where: { $0.isKeyWindow })?.rootViewController else {
          reply(FlutterError(code:"camera", message:"Camera unavailable", details:nil)); return
        }
        let picker = UIImagePickerController()
        picker.sourceType = .camera
        picker.delegate = self
        self.pending = reply
        root.present(picker, animated: true)
      case "reminders":
        let center = UNUserNotificationCenter.current()
        let times = call.arguments as? [NSNumber] ?? []
        center.removeAllPendingNotificationRequests()
        if times.isEmpty { reply(true); return }
        center.requestAuthorization(options:[.alert,.sound]) { granted, _ in
          guard granted else { DispatchQueue.main.async { reply(false) }; return }
          Task { @MainActor in
            do {
              for (i, stamp) in times.prefix(50).enumerated() {
                let wait = stamp.doubleValue/1000 - Date().timeIntervalSince1970
                if wait <= 0 { continue }
                let body = UNMutableNotificationContent()
                body.title = "Sodiq Maxsum"; body.body = "Qabul vaqti yaqinlashdi"; body.sound = .default
                let trigger = UNTimeIntervalNotificationTrigger(timeInterval: wait, repeats:false)
                try await center.add(UNNotificationRequest(identifier:"sm-\(i)",content:body, trigger:trigger))
              }
              reply(true)
            } catch { reply(false) }
          }
        }
      default: reply(FlutterMethodNotImplemented)
      }
    }
  }
  func imagePickerControllerDidCancel(_ picker: UIImagePickerController) {
    picker.dismiss(animated:true); pending?(nil); pending=nil
  }
  func imagePickerController(_ picker: UIImagePickerController, didFinishPickingMediaWithInfo info: [UIImagePickerController.InfoKey:Any]) {
    picker.dismiss(animated:true)
    defer { pending=nil }
    guard let image = info[.originalImage] as? UIImage else { pending?(nil); return }
    let scale = min(1, 1500/max(image.size.width,image.size.height))
    let size = CGSize(width:image.size.width*scale,height:image.size.height*scale)
    let format = UIGraphicsImageRendererFormat()
    format.scale=1; format.opaque=true
    let resized = UIGraphicsImageRenderer(size:size,format:format).image { _ in image.draw(in:CGRect(origin:.zero,size:size)) }
    guard let data = resized.jpegData(compressionQuality:0.82) else { pending?(nil); return }
    pending?(FlutterStandardTypedData(bytes:data))
  }
}

extension AppDelegate: UIDocumentPickerDelegate {
  private func finishDocument(_ result: Any?) {
    if let url=outFile {try? FileManager.default.removeItem(at:url)}
    outFile=nil
    pending?(result)
    pending=nil
  }
  func documentPickerWasCancelled(_ controller: UIDocumentPickerViewController) { finishDocument(nil) }
  func documentPicker(_ controller: UIDocumentPickerViewController,didPickDocumentsAt urls:[URL]){
    if outFile != nil {finishDocument(true);return}
    guard let url=urls.first else {finishDocument(nil);return}
    let scoped=url.startAccessingSecurityScopedResource()
    defer {if scoped {url.stopAccessingSecurityScopedResource()}}
    do {
      let handle=try FileHandle(forReadingFrom:url)
      defer {try? handle.close()}
      guard let data=try handle.read(upToCount:5242881),data.count<=5242880 else {finishDocument(FlutterError(code:"size",message:"5 MB",details:nil));return}
      finishDocument(FlutterStandardTypedData(bytes:data))
    }catch{finishDocument(FlutterError(code:"read",message:nil,details:nil))}
  }
}
