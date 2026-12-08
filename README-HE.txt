Yohai Is a Dev — הוראות התקנה

1. צרו פרויקט חדש ב-Supabase.
2. פתחו SQL Editor, הדביקו את כל התוכן של supabase-setup.sql והריצו (Run).
3. העתיקו את Project URL ואת Publishable key מתוך Project Settings > API Keys.
4. פתחו config.js והחליפו את שתי מילות ה-PASTE בערכים שלכם. אין להכניס Secret key או service_role לקובץ הזה.
5. העלו את כל הקבצים שבתיקייה הזאת לשורש של מאגר GitHub חדש בשם yohai-site.
6. הפעילו GitHub Pages דרך Settings > Pages > Deploy from a branch > main > /(root).
7. הירשמו באתר עם האימייל שלכם. לאחר מכן חזרו ל-Supabase SQL Editor, החליפו YOUR_EMAIL_HERE באימייל של החשבון שלכם בשורת ה-UPDATE שבתחתית קובץ ה-SQL והריצו רק את שורת ה-UPDATE. אל תשלחו את הסיסמה או המפתחות לאף אחד.

הערות:
- תפקיד owner יכול למנות ולהסיר admins דרך פונקציית manage_admin ב-Supabase SQL Editor. כדי למנות: select public.manage_admin('USER-UUID', true); כדי להסיר: select public.manage_admin('USER-UUID', false); את UUID המשתמש מוצאים בטבלת profiles.
- חסימה/ביטול חסימה: select public.manage_ban('USER-UUID', true/false); אדמינים לא יכולים לחסום בעלים או אדמינים אחרים.
- זהו בסיס ראשוני. לפני פתיחה לקהל גדול יש לבצע בדיקות אבטחה, להגדיר אימות אימייל, כתובות Redirect נכונות והגנות נגד ספאם.
