from playwright.sync_api import sync_playwright
from tempfile import TemporaryDirectory
from subprocess import Popen,PIPE
from secrets import token_hex
import os,shutil
with TemporaryDirectory() as tmp,sync_playwright() as pw:
 proc=Popen(['node','local-server.mjs'],env=dict(os.environ,SM_DESKTOP_DATA_DIR=tmp,SM_HTTPS_ORIGIN=''),stdin=PIPE,stdout=PIPE)
 try:
  errors=[];start=proc.stdout.readline().decode().strip().split(' ')[1]
  browser=pw.chromium.launch(executable_path=os.getenv('CHROME') or shutil.which('chromium'),args=['--no-sandbox'])
  pg=browser.new_page();pg.set_default_timeout(4500)
  errors=[];pg.on('pageerror',lambda e:errors.append(str(e)))
  pg.on('dialog',lambda d:(print('dialog',d.message[:80]),d.dismiss()))
  pg.goto(start);pwd=token_hex(15)
  pg.fill('#password',pwd);pg.fill('#confirm',pwd);pg.click('button')
  pg.fill('#loginForm [name=username]','admin');pg.fill('#loginForm [name=password]',pwd);pg.click('#loginForm button')
  pg.wait_for_selector('#clinicMain');pg.evaluate("location.hash='settings/catalog'")
  root=pg.locator('#plans40');root.locator('input').first.fill('Demo');root.locator('input').nth(1).fill('25000')
  root.get_by_text('Saqlash',exact=True).click();root.get_by_text('Demo',exact=True).wait_for()
  pg.evaluate("""async()=>{state.patients.push({id:'p',name:'Demo',patientNumber:1,year:'1990'});await save();location.hash='bemor/p'}""")
  card=pg.locator('#card40')
  card.get_by_text('Anamnez',exact=True).click();card.locator('textarea').first.fill('Test')
  card.get_by_text('Saqlash',exact=True).click();pg.wait_for_timeout(450)
  card.get_by_text('Rejalar',exact=True).click();card.locator('input').first.fill('11')
  card.get_by_text('Rejaga qo‘shish',exact=True).click();card.get_by_text('Bajarildi',exact=True).wait_for()
  for name in ['Tish tarixi','Moliya','Hujjatlar','Fotogalereya','Rentgen','O‘zgarishlar','Umumiy']:
   card.get_by_text(name,exact=True).click()
  assert not errors,errors
  print('PASS web')
 finally:
  print(errors[:3]);proc.stdin.close();proc.wait()
