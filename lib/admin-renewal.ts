import {NextRequest,NextResponse} from "next/server";
import {createSession,readSession,sessionCookie,sessionOptions,type Session} from "./admin-session";
import {requestStore} from "./server-store";

export function setOfficeSession(response:NextResponse,session:Session){
  response.cookies.set(sessionCookie,createSession(session.token,session.expires,session.refreshToken,session.refreshExpires),
    {...sessionOptions,expires:new Date(session.refreshExpires??session.expires)});
  return response;
}
export function withRenewal(response:Response,session:Session|null,renewed:boolean){
  return renewed&&session?setOfficeSession(new NextResponse(response.body,{status:response.status,headers:response.headers}),session):response;
}
export function sessionFromResult(data:{token?:unknown;expiresAt?:unknown;refreshToken?:unknown;refreshExpiresAt?:unknown}):Session|null{
  const expires=typeof data.expiresAt==="string"?Date.parse(data.expiresAt):NaN;
  if(typeof data.token!=="string"||!/^[a-f0-9]{64}$/i.test(data.token)||!Number.isFinite(expires)||expires<=Date.now())return null;
  if(data.refreshToken!=null){
    const refreshExpires=typeof data.refreshExpiresAt==="string"?Date.parse(data.refreshExpiresAt):NaN;
    if(typeof data.refreshToken!=="string"||!/^[a-f0-9]{64}$/i.test(data.refreshToken)||!Number.isFinite(refreshExpires)||refreshExpires<expires)return null;
    return {token:data.token,expires,refreshToken:data.refreshToken,refreshExpires};
  }
  return {token:data.token,expires}; // old API compatibility during staged deployment
}
export async function renewOfficeSession(request:NextRequest):Promise<{session:Session|null;renewed:boolean;failure?:401|503}>{
  const session=readSession(request);
  if(!session)return {session:null,renewed:false};
  if(session.expires>Date.now()+5*60_000)return {session,renewed:false};
  if(!session.refreshToken)return {session:session.expires>Date.now()?session:null,renewed:false};
  // Never erase a valid cookie or trigger logout because the API/DB is temporarily offline.
  try{
    const result=await requestStore("/api/v1/admin/auth/refresh","",{method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({token:session.token,refreshToken:session.refreshToken})});
    if(result.status===401||result.status===403)return {session:null,renewed:false,failure:401};
    if(!result.ok)return {session:null,renewed:false,failure:503};
    const refreshed=sessionFromResult(await result.json());
    return refreshed?{session:refreshed,renewed:true}:{session:null,renewed:false,failure:503};
  }catch{return {session:null,renewed:false,failure:503};}
}
