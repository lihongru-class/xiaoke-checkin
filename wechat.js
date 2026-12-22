const endpoint = typeof WECHAT_LOGIN_ENDPOINT === 'string' ? WECHAT_LOGIN_ENDPOINT : ''
const pendingKey = 'xiaoke.wechat.pending'
const sessionKey = 'xiaoke.wechat.session'
const hex = bytes => Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('')

export const wechatConfigured = Boolean(endpoint)

async function request(action, fields = {}, session = '') {
 const headers = {'Content-Type':'application/json'}
 if(session)headers.Authorization='Bearer '+session
 const response=await fetch(endpoint,{method:'POST',headers,body:JSON.stringify({action,...fields}),signal:AbortSignal.timeout(12000)})
 const result=await response.json()
 if(!response.ok){
  const error=new Error(result.error||'微信登录暂时不可用。')
  error.status=response.status
  throw error
 }
 return result
}

export async function openWechatQr() {
 const proof=hex(crypto.getRandomValues(new Uint8Array(32)))
 const bytes=new TextEncoder().encode(proof)
 const proofHash=hex(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)))
 const {state,url}=await request('begin',{proofHash})
 const destination=new URL(url)
 if(destination.origin!=='https://open.weixin.qq.com'||destination.pathname!=='/connect/qrconnect')throw Error('微信登录地址无效。')
 sessionStorage.setItem(pendingKey,JSON.stringify({state,proof}))
 location.assign(destination.href)
}

export async function finishWechatQr() {
 if(!wechatConfigured)return false
 const url=new URL(location.href)
 const code=url.searchParams.get('code')
 const state=url.searchParams.get('state')
 if(!code||!state)return false
 url.searchParams.delete('code')
 url.searchParams.delete('state')
 history.replaceState(null,'',url)
 const attempt=JSON.parse(sessionStorage.getItem(pendingKey)||'null')
 if(!attempt||attempt.state!==state)throw Error('这次扫码请求已失效，请重新打开二维码。')
 sessionStorage.removeItem(pendingKey)
 const result=await request('complete',{code,state,proof:attempt.proof})
 localStorage.setItem(sessionKey,JSON.stringify(result))
 return true
}

function currentSession(){
 const saved=JSON.parse(localStorage.getItem(sessionKey)||'null')
 if(!saved||Date.parse(saved.expiresAt)<=Date.now())return null
 return saved.session
}

export async function wechatStatus(){
 const session=currentSession()
 if(!session)return false
 try{
  await request('status',{},session)
  return true
 }catch(error){
  if(error.status!==401)throw error
  localStorage.removeItem(sessionKey)
  return false
 }
}

export async function logoutWechat(){
 const session=currentSession()
 if(session)await request('logout',{},session)
 localStorage.removeItem(sessionKey)
}
