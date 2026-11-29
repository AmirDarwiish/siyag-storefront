import {NextRequest,NextResponse} from "next/server";
import {adminConfigured,sameOrigin,sessionCookie,sessionOptions} from "@/lib/admin-session";
import {renewOfficeSession,sessionFromResult,setOfficeSession,withRenewal} from "@/lib/admin-renewal";
import {requestStore} from "@/lib/server-store";
import type {StaffUser} from "@/lib/admin";

const headers={"Cache-Control":"no-store"};
const json=(data:unknown,status=200)=>NextResponse.json(data,{status,headers});
const unavailable=()=>json({detail:"تعذّر الاتصال بخادم الإدارة. حاول مرة أخرى."},503);
const forbidden=()=>json({detail:"الطلب صادر من عنوان غير مسموح."},403);
const bearer=(token:string)=>({Authorization:"Bearer "+token});

export async function GET(request:NextRequest){
  const configured=adminConfigured();
  if(request.headers.get("sec-fetch-site")==="cross-site")return forbidden();
  const {session,renewed,failure}=await renewOfficeSession(request);
  if(failure===503)return unavailable();
  if(!session)return json({configured,user:null});
  try{
    const result=await requestStore("/api/v1/admin/auth/me","",{headers:bearer(session.token)});
    if(result.status===401||result.status===403){
      const response=json({configured,user:null});
      response.cookies.set(sessionCookie,"",{...sessionOptions,maxAge:0});
      return response;
    }
    return result.ok?withRenewal(json({configured,user:await result.json()}),session,renewed):unavailable();
  }catch{return unavailable()}
}

async function authenticate(request:NextRequest,change:boolean){
  if(!sameOrigin(request))return forbidden();
  if(!adminConfigured())return json({detail:"جلسات الإدارة غير مفعّلة على الخادم."},503);
  const renewal=change?await renewOfficeSession(request):null;
  if(renewal?.failure===503)return unavailable();
  const session=renewal?.session;
  if(change&&!session)return json({detail:"انتهت جلسة الإدارة. سجّل الدخول من جديد."},401);
  const body=await request.json().catch(()=>null);
  const fields=change?["currentPassword","newPassword"]:["email","password"];
  if(!fields.every(field=>typeof body?.[field]==="string"&&body[field].length>0&&body[field].length<=(field==="email"?254:128)))
    return json({detail:"راجع بيانات الدخول وكلمة المرور."},400);
  try{
    const result=await requestStore("/api/v1/admin/auth/"+(change?"password":"login"),"",{
      method:change?"PUT":"POST",headers:{"Content-Type":"application/json",...(session?bearer(session.token):{})},
      body:JSON.stringify(Object.fromEntries(fields.map(field=>[field,body[field]]))),
    });
    const data=await result.json().catch(()=>null);
    if(result.status===429)return json({detail:"محاولات كثيرة. جرّب مرة أخرى بعد دقيقة."},429);
    if(!result.ok){
      if(result.status===400||result.status===401)return json({detail:data?.detail||"راجع بيانات الدخول."},result.status);
      return unavailable();
    }
    const user=data?.user as StaffUser|undefined;
    const fresh=sessionFromResult(data??{});
    if(!user||!fresh)return unavailable();
    return setOfficeSession(json({user}),fresh);
  }catch{return unavailable()}
}
export const POST=(request:NextRequest)=>authenticate(request,false);
export const PUT=(request:NextRequest)=>authenticate(request,true);

export async function DELETE(request:NextRequest){
  if(!sameOrigin(request))return forbidden();
  const {session,failure}=await renewOfficeSession(request);
  if(failure===503)return unavailable();
  if(session){
    try{
      const result=await requestStore("/api/v1/admin/auth/session","",{method:"DELETE",headers:bearer(session.token)});
      if(!result.ok&&result.status!==401&&result.status!==403)return unavailable();
    }catch{return unavailable()}
  }
  const response=json({user:null});
  response.cookies.set(sessionCookie,"",{...sessionOptions,maxAge:0});
  return response;
}
