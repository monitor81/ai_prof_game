import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
const server=createServer(async({url},res)=>{
 try{
 const file=url==='/'?'/index.html':url
 if(!/^\/[\w./-]+$/.test(file)||file.includes('..'))throw Error()
 res.setHeader('Content-Type',({js:'application/javascript',css:'text/css',svg:'image/svg+xml',html:'text/html'})[file.split('.').pop()]||'application/octet-stream')
 res.end(await readFile('dist'+file))
 }catch{res.writeHead(404).end()}
}).listen(0,'127.0.0.1')
try{
const browser=await chromium.launch({channel:'chrome'})
try{
for(const width of [1366,375]){
 const p=await browser.newPage({viewport:{width,height:820}})
 p.setDefaultTimeout(5000)
 p.on('pageerror',console.error)
 const click=t=>p.getByText(t,{exact:true}).first().click()
 const option=k=>p.locator('.grid button').nth(k).click()
 const fit=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 await p.goto('http://127.0.0.1:'+server.address().port)
 await p.waitForSelector('h1')
 await p.evaluate(()=>document.fonts.ready)
 await fit()
 await p.screenshot({path:process.env.TEMP+'/fest'+width+'.png'})
 await p.keyboard.press('Tab')
 await p.keyboard.press('Enter')
 await p.waitForSelector('.link')
 await fit()
 if(width===375)await click('Пропустить анкету')
 else{
 await option(0);await option(10);await option(11)
 assert.equal(await p.locator('[aria-pressed=true]').count(),2)
 await option(15);await click('К первой миссии')
 }
 for(let i=0;i<5;i++){
 await fit()
 if(i===2||i===3){
 await option(0);await click('Не совсем.');await click('Попробовать ещё раз')
 await option(i===2?3:1);await click('Верно!');await click('Продолжить')
 }
 if(!i){await option(1);await click('Изменить выбор')}
 await option(width===375?[0,0,0,0,0][i]:[0,1,2,3,0][i])
 if(i===1){
 const before=await p.locator('.mine').innerText()
 await p.reload()
 assert.equal(await p.locator('.mine').innerText(),before)
 await click('Назад');await click('Следующая миссия')
 }
 await click(i===4?'Узнать результат':'Следующая миссия')
 }
 if(width===375){
 assert.equal(await p.locator('.grid button').count(),5)
 await option(4);await p.waitForSelector('article')
 await option(1)
 assert.match(await p.locator('article').innerText(),/Баллы — 2/)
 }else{
 assert.match(await p.locator('article').innerText(),/Баллы — 5/)
 assert.equal(await p.locator('.reason').count(),3)
 }
 await fit()
 await click('Все 10 профессий')
 assert.equal(await p.locator('.grid button').count(),10)
 await option(9);await fit()
 p.once('dialog',d=>d.accept())
 await p.locator('.reset').click()
 await p.waitForSelector('.hero')
 await p.reload();await p.waitForSelector('.hero')
 assert.equal(await p.evaluate(()=>localStorage.length),0)
 console.log(width,'OK')
}
}finally{await browser.close()}
}finally{server.close()}

