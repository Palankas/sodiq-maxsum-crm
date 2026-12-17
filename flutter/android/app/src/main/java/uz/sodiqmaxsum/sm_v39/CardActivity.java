package uz.sodiqmaxsum.sm_v39;
import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import io.flutter.embedding.engine.FlutterEngine;
import io.flutter.plugin.common.MethodChannel;
import java.io.*;

public class CardActivity extends MainActivity {
 private MethodChannel.Result pending;
 private byte[] export;
 @Override public void configureFlutterEngine(FlutterEngine engine){
  super.configureFlutterEngine(engine);
  new MethodChannel(engine.getDartExecutor().getBinaryMessenger(),"sm/card").setMethodCallHandler((call,r)->{
   try{
    if(call.method.equals("dial")){
     String num=call.arguments();
     if(!num.matches("[0-9]{7,15}"))throw new IllegalArgumentException();
     startActivity(new Intent(Intent.ACTION_DIAL,Uri.parse("tel:+"+num)));r.success(null);return;
    }
    if(pending!=null){r.error("busy",null,null);return;}
    if(call.method.equals("pick")){
     Intent i=new Intent(Intent.ACTION_OPEN_DOCUMENT).setType("*/*").addCategory(Intent.CATEGORY_OPENABLE);
     i.putExtra(Intent.EXTRA_MIME_TYPES,new String[]{"image/png","image/jpeg","application/pdf"});
     pending=r;startActivityForResult(i,405);
    }else if(call.method.equals("export")){
     export=call.argument("bytes");
     String mime=call.argument("mime");
     pending=r;startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).setType(mime).putExtra(Intent.EXTRA_TITLE,"SM."+mime.split("/")[1]),406);
    }else r.notImplemented();
   }catch(Exception e){pending=null;export=null;r.error("file",null,null);}
  });
 }
 @Override protected void onActivityResult(int code,int result,Intent intent){
  super.onActivityResult(code,result,intent);
  if((code!=405&&code!=406)||pending==null)return;
  try{
   if(result!=Activity.RESULT_OK||intent==null){pending.success(null);return;}
   Uri uri=intent.getData();
   if(!"content".equals(uri.getScheme()))throw new IOException();
   if(code==405){
    try(InputStream in=getContentResolver().openInputStream(uri); ByteArrayOutputStream out=new ByteArrayOutputStream()){
     byte[] b=new byte[16384];int n;
     while((n=in.read(b))!=-1){if(out.size()+n>5242880)throw new IOException();out.write(b,0,n);}
     pending.success(out.toByteArray());
    }
   }else{
    try(OutputStream out=getContentResolver().openOutputStream(uri)){out.write(export);}
    pending.success(true);
   }
  }catch(Exception e){pending.error("file","5 MB",null);}finally{pending=null;export=null;}
 }
}
