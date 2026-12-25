import {useLanguage} from './Language';
import {useUiText} from './ui-localization';

/** Static interface copy. Never translate or rewrite beneficiary/center names,
 * notes, user questions, AI answers, or other stored content. */
export const intelligenceLabels: Record<string,string> = {
 'Awaiting live data':'تازہ ریکارڈ کا انتظار',
 'Awaiting map data':'نقشے کے ریکارڈ کا انتظار',
 'Operational notifications':'عملی اطلاعات',
 'Stock pressure now and forecast shortages tomorrow':'موجودہ ذخیرے پر دباؤ اور کل کی متوقع کمی',
 'Checking alerts…':'اطلاعات دیکھی جا رہی ہیں…','Checking forecasts…':'پیش گوئی دیکھی جا رہی ہے…',
 'Could not load stock alerts.':'ذخیرے کی اطلاعات لوڈ نہیں ہو سکیں۔','Could not load forecast alerts.':'پیش گوئی کی اطلاعات لوڈ نہیں ہو سکیں۔',
 'No open-request shortage alerts returned.':'زیر التوا درخواستوں کے لیے ذخیرے کی کمی کی کوئی اطلاع نہیں۔',
 'No forecast shortage alerts returned.':'متوقع کمی کی کوئی اطلاع نہیں۔',
 'expected meals':'متوقع کھانے','Expected meals':'متوقع کھانے','Current stock':'موجودہ ذخیرہ',
 'meals short':'کھانے کم','units short':'یونٹ کم','open demand':'زیر التوا طلب','in stock':'ذخیرے میں','stock':'ذخیرہ','shortage':'کمی','expected':'متوقع','available':'دستیاب','open':'زیر التوا','requests':'درخواستیں',
 'Open-request stock shortages':'زیر التوا درخواستوں کے لیے ذخیرے کی کمی',
 'Categories where open demand exceeds current stock':'وہ اقسام جن میں طلب موجودہ ذخیرے سے زیادہ ہے',
 'Unable to load shortages.':'کمی کی تفصیلات لوڈ نہیں ہو سکیں۔','No open-request shortages returned.':'زیر التوا درخواستوں میں ذخیرے کی کمی نہیں ملی۔',
 'Recent recorded activity':'حالیہ درج شدہ سرگرمیاں','Latest actions in the welfare audit trail':'فلاحی ریکارڈ میں درج آخری کارروائیاں',
 'Unable to load recent activity.':'حالیہ سرگرمیاں لوڈ نہیں ہو سکیں۔','No recent activity returned.':'حالیہ سرگرمیاں نہیں ملیں۔',
 'Request created':'درخواست بنائی گئی','Request pending':'درخواست زیر التوا','Request approved':'درخواست منظور ہوئی','Request rejected':'درخواست نامنظور ہوئی','Duplicate same':'مماثل مستحق کی تصدیق ہوئی','Duplicate different':'مختلف مستحق کی تصدیق ہوئی','Duplicate needs review':'مماثلت کا جائزہ درکار','Allocated':'مختص شدہ','Delivered':'تقسیم شدہ','Demo data initialized':'فرضی ریکارڈ تیار ہوئے',
 "Tomorrow's forecast snapshot":'کل کی پیش گوئی کا خلاصہ','Expected meals against current food stock':'موجودہ کھانے کے ذخیرے کے مقابلے میں متوقع کھانے',
 'Unable to load forecasts.':'پیش گوئی لوڈ نہیں ہو سکی۔','Loading forecasts…':'پیش گوئی لوڈ ہو رہی ہے…','No forecasts returned.':'کوئی پیش گوئی نہیں ملی۔',
 'Forecast plan summary':'پیش گوئی کی منصوبہ بندی کا خلاصہ','Centers with an estimate':'تخمینہ والے مراکز','Centers with projected shortage':'متوقع کمی والے مراکز','Projected meals short':'متوقع کھانوں کی کمی',
 'An estimate, not a promise of demand. Shortages are added per center; surplus at one center does not erase a shortage at another.':'یہ ایک تخمینہ ہے، حتمی طلب نہیں۔ ہر مرکز کی کمی الگ سے جمع ہوتی ہے؛ ایک مرکز کا اضافی ذخیرہ دوسرے کی کمی ختم نہیں کرتا۔',
 'Insufficient history at some centers; their missing estimates are not counted as zero.':'کچھ مراکز کا سابقہ ریکارڈ ناکافی ہے؛ ان کے غیر دستیاب تخمینے صفر نہیں سمجھے گئے۔',
 'Forecast evidence':'پیش گوئی کے شواہد','Recorded observations':'درج شدہ مشاہدات','Planning buffer':'منصوبہ بندی کا اضافی تناسب','History coverage':'سابقہ ریکارڈ کی مقدار',
 'Normal history coverage':'معمول کے مطابق سابقہ ریکارڈ','Limited history coverage':'محدود سابقہ ریکارڈ','Insufficient history':'ناکافی سابقہ ریکارڈ',
 '70% recent 7 observations + 30% same weekday + planning buffer':'حالیہ ۷ مشاہدات کا ۷۰٪ + اسی ہفتہ وار دن کا ۳۰٪ + منصوبہ بندی کا اضافی تناسب',
 'Recent up to 7 observations + planning buffer':'حالیہ زیادہ سے زیادہ ۷ مشاہدات + منصوبہ بندی کا اضافی تناسب',
 'Insufficient recorded data':'ناکافی درج شدہ ریکارڈ',
 'Digitize fictional forms and review extracted fields.':'فرضی فارم ڈیجیٹل بنائیں اور اخذ شدہ معلومات کا جائزہ لیں۔',
 'Investigate duplicate signals with human oversight.':'انسانی نگرانی میں ممکنہ مماثلت کی جانچ کریں۔',
 'Forecast tomorrow’s meals by welfare center.':'فلاحی مرکز کے لحاظ سے کل کے کھانوں کا تخمینہ لگائیں۔',
 'Ask questions about aggregate operational data.':'مجموعی عملی ریکارڈ سے متعلق سوال پوچھیں۔',
 'Filtered center totals':'فلٹر کردہ مراکز کے مجموعے','Area unspecified':'علاقہ درج نہیں','Reset filters':'فلٹر ہٹائیں','From:':'ابتدائی تاریخ:','To:':'آخری تاریخ:',
 'From date must not be after to date.':'ابتدائی تاریخ آخری تاریخ کے بعد نہیں ہو سکتی۔',
 'Marker size reflects aggregate center request count. These are center-level pressure markers, not a continuous heatmap or household locations. If map tiles fail, the center table remains available.':'نشان کا سائز مرکز کی مجموعی درخواستوں کی تعداد بتاتا ہے۔ یہ مرکز کی سطح کی طلب کے نشانات ہیں، مسلسل ہیٹ میپ یا گھروں کی جگہ نہیں۔ نقشے کی ٹائلیں نہ ملنے پر بھی مرکز کی جدول دستیاب رہتی ہے۔',
 'Choose a marker or select a welfare center below.':'نقشے کا نشان یا نیچے دیا گیا فلاحی مرکز منتخب کریں۔','Shortage recorded':'کمی درج ہے','No shortage recorded':'کمی درج نہیں',
 'Loading center data…':'مراکز کا ریکارڈ لوڈ ہو رہا ہے…','No centers returned.':'کوئی مرکز نہیں ملا۔','Recorded requests across centers':'مراکز میں درج شدہ درخواستیں','Loading area data…':'علاقوں کا ریکارڈ لوڈ ہو رہا ہے…','No area totals returned.':'علاقوں کے مجموعے نہیں ملے۔',
 'How stock pressure is calculated':'ذخیرے پر دباؤ کا حساب کیسے کیا جاتا ہے',
 'Only pending and approved requests count as open demand. Stock is current. A surplus in one aid category cannot offset another category’s shortage.':'صرف زیر التوا اور منظور شدہ درخواستیں کھلی طلب میں شامل ہیں۔ ذخیرہ موجودہ ہے۔ ایک قسم کا زائد ذخیرہ دوسری قسم کی کمی پوری نہیں کرتا۔',
 'Category shortage = max(0, open demand − current stock).':'قسم کی کمی = کھلی طلب منفی موجودہ ذخیرہ (کم سے کم صفر)۔',
 'Total short units by aid category':'امداد کی ہر قسم میں کم یونٹ','Categories have different units; do not add meals, ration kits and medical referrals together.':'ہر قسم کی اکائی الگ ہے؛ کھانوں، راشن پیکٹوں اور طبی حوالہ جات کو آپس میں جمع نہ کریں۔',
 'Loading OpenStreetMap basemap. Center coordinates remain available.':'اوپن اسٹریٹ میپ کی بنیاد لوڈ ہو رہی ہے۔ مراکز کے مقام دستیاب ہیں۔',
 'OpenStreetMap basemap loaded.':'اوپن اسٹریٹ میپ کی بنیاد لوڈ ہو گئی۔',
 'Some basemap tiles are unavailable. Center locations remain visible on the neutral grid.':'نقشے کی کچھ ٹائلیں دستیاب نہیں۔ مراکز کے مقام سادہ گرڈ پر دکھائی دے رہے ہیں۔',
 'Basemap unavailable. Showing actual center coordinates on a neutral reference grid; this is not a street map.':'نقشے کی بنیاد دستیاب نہیں۔ مراکز کے اصل نقاط سادہ حوالہ جاتی گرڈ پر دکھائے جا رہے ہیں؛ یہ سڑکوں کا نقشہ نہیں۔',
 'Grid lines are a neutral visual reference only. Select a labeled center or use its detail button in the table.':'گرڈ لائنیں صرف بصری حوالہ ہیں۔ نام والا مرکز منتخب کریں یا جدول میں اس کی تفصیلات کا بٹن استعمال کریں۔',
 'Fit visible centers':'دکھائی دینے والے مراکز نقشے میں دکھائیں','Inspect center details':'مرکز کی تفصیلات دیکھیں',
 'No valid center coordinates are available. The center list and table remain available.':'مراکز کے درست نقاط دستیاب نہیں۔ مراکز کی فہرست اور جدول دستیاب ہیں۔',
 'Welfare center coordinates':'فلاحی مراکز کے نقاط','No chart data available':'چارٹ کا ریکارڈ دستیاب نہیں','Bar chart':'بار چارٹ','Line chart':'لائن چارٹ','Unknown':'نامعلوم','Not available':'دستیاب نہیں','Exact chart values':'چارٹ کی درست اقدار','Recorded count':'درج شدہ تعداد','Demand':'طلب','Fulfilled':'پوری شدہ طلب','Count':'تعداد',
 'Operations':'عملی سرگرمیاں','A MORE INFORMED RESPONSE':'بہتر معلومات پر مبنی جواب',
 'What would you like to understand?':'آپ کیا سمجھنا چاہتے ہیں؟','Ask a question about your current operational data or choose one of these areas to explore.':'اپنے موجودہ عملی ریکارڈ سے متعلق سوال کریں یا ان موضوعات میں سے ایک منتخب کریں۔',
 'Which centers face stock shortages?':'کن مراکز کو ذخیرے کی کمی کا سامنا ہے؟','What does tomorrow’s meal forecast show?':'کل کے کھانوں کی پیش گوئی کیا بتاتی ہے؟','How many requests need review?':'کتنی درخواستوں کا جائزہ باقی ہے؟',
 'Inventory & stock':'ذخیرہ اور دستیابی','Demand forecasting':'طلب کی پیش گوئی','Request operations':'درخواستوں کی سرگرمیاں',
 'Advice supports human decisions; it cannot approve or allocate aid.':'مشورہ انسانی فیصلوں کی مدد کرتا ہے؛ یہ امداد منظور یا مختص نہیں کر سکتا۔',
 'Response':'جواب','Generated':'تیار شدہ','Verify recommendations before action.':'کارروائی سے پہلے سفارشات کی تصدیق کریں۔','Each question uses current aggregate facts':'ہر سوال موجودہ مجموعی حقائق استعمال کرتا ہے',
 'Responsible AI':'ذمہ دار اے آئی','Human decisions remain central':'انسانی فیصلے بنیادی حیثیت رکھتے ہیں','Aggregate facts only':'صرف مجموعی حقائق',
 'No names, individual records or beneficiary identifiers.':'نام، انفرادی ریکارڈ یا مستحقین کی شناخت شامل نہیں۔',
 'Recorded facts used':'استعمال شدہ درج شدہ حقائق','Evidence appears after a successful response':'کامیاب جواب کے بعد شواہد ظاہر ہوں گے',
 'Center references (local labels)':'مراکز کے حوالے (مقامی نام)','Forecast facts':'پیش گوئی کے حقائق','Center stock and demand':'مرکز کا ذخیرہ اور طلب',
 'projected shortage':'متوقع کمی','Ask Copilot to retrieve current aggregate facts. If the AI provider is unavailable, the application displays its error instead of inventing guidance.':'کوپائلٹ سے موجودہ مجموعی حقائق حاصل کرنے کو کہیں۔ اگر اے آئی سروس دستیاب نہیں تو نظام من گھڑت رہنمائی کے بجائے خرابی دکھاتا ہے۔'
};

export function useIntelText() {
 const {urdu}=useLanguage(),ui=useUiText();
 return (value:string)=>urdu?(intelligenceLabels[value]??ui(value)):value;
}
export const intelPretty=(value:unknown)=>String(value??'—').replaceAll('_',' ').toLowerCase().replace(/^./,x=>x.toUpperCase());
export function localIntelDate(value:unknown,urdu:boolean,mode:'date'|'datetime'|'time'='datetime'){
 if(value===null||value===undefined||value==='')return '—';
 const d=value instanceof Date?value:new Date(String(value));
 if(!Number.isFinite(d.getTime()))return '—';
 const locale=urdu?'ur-PK':'en-PK', timeZone='Asia/Karachi';
 return new Intl.DateTimeFormat(locale, mode==='date'?{dateStyle:'medium',timeZone}:mode==='time'?{timeStyle:'short',timeZone}:{dateStyle:'medium',timeStyle:'short',timeZone}).format(d);
}
