import type {Metadata} from "next";
import type {ReactNode} from "react";
import {AdminDashboard} from "@/components/admin/dashboard";
import "./office.css";
export const metadata:Metadata={title:"SIYAG Office",manifest:"/admin/manifest.webmanifest",appleWebApp:{capable:true,title:"SIYAG Office",statusBarStyle:"default"},icons:{apple:"/brand/office-icon-192.png"},robots:{index:false,follow:false}};
export default function OfficeLayout({children}:{children:ReactNode}){return <><AdminDashboard/>{children}</>}
