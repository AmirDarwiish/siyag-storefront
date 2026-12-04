import type {Content} from './store';
export const fragranceCampaigns:Content[]=[
 {slug:'campaign-siyag-1',titleEn:'Warmth that stays.',titleAr:'دفء يسيب أثر',textEn:'Vanilla · Chestnut · Cinnamon',textAr:'فانيليا · كستناء · قرفة',imageUrl:'/brand/campaigns/siyag-1.webp',actionUrl:'/products/siyag-1',actionEn:'Discover SIYAG 1',actionAr:'اكتشف SIYAG 1'},
 {slug:'campaign-siyag-13',titleEn:'Softness with presence.',titleAr:'نعومة ليها حضور',textEn:'Jasmine · Bulgarian rose · Musk',textAr:'ياسمين · ورد بلغاري · مسك',imageUrl:'/brand/campaigns/siyag-13.webp',actionUrl:'/products/siyag-13',actionEn:'Discover SIYAG 13',actionAr:'اكتشف SIYAG 13'},
];
export function homeCampaignBanners(rows:Content[]){
 return [...fragranceCampaigns,...rows.filter(row=>!fragranceCampaigns.some(campaign=>campaign.actionUrl===row.actionUrl))];
}
