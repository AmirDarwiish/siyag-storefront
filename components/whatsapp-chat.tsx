"use client";
import {useStore} from './store-context';

export function WhatsAppChat(){
 const {tr}=useStore();
 return <a className="whatsapp-chat" href="https://wa.me/201027499616" target="_blank" rel="noopener noreferrer" aria-label={tr('Chat with SIYAG on WhatsApp','تواصل مع SIYAG على واتساب')}>
  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
   <path d="M20.5 11.7a8.5 8.5 0 0 1-12.7 7.4L3 20.5l1.4-4.7a8.5 8.5 0 1 1 16.1-4.1Z" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/>
   <path d="M8.3 7.2c-.4-.1-.7 0-1 .4-.4.5-.6 1.1-.4 1.9.5 2 2.6 4.4 4.9 5.4 1.3.6 2.3.6 2.9-.2.3-.4.5-1.1.1-1.3l-1.7-.9c-.3-.1-.5-.1-.7.2l-.6.7c-.2.2-.4.2-.7.1-1.1-.5-2-1.3-2.6-2.3-.1-.2-.1-.4.1-.6l.5-.7c.2-.2.2-.4.1-.7L8.6 7.5c-.1-.2-.2-.3-.3-.3Z" fill="currentColor"/>
  </svg>
 </a>;
}
