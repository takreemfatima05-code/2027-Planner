# 2027 Planner (HTML, CSS, JS + Supabase)

## Setup
1. supabase.com par project banayein. SQL Editor mein `schema.sql` run karein.
2. Authentication > Users > Add user (Auto Confirm on), do users: `ayesha@planner.local`, `ali@planner.local` (apne naam rakhein). Login username = @ se pehle wala hissa.
3. Authentication settings mein public sign-ups band karein.
4. SQL Editor (emails apne wale):
   insert into profiles select id, split_part(email,'@',1) from auth.users;
5. `config.js` mein Project URL aur anon key daalein (static site hai, is liye .env nahi).

## Local
`python3 -m http.server` phir http://localhost:8000

## GitHub + link
Repo mein ye files push karein, phir Settings > Pages > Deploy from branch > main / root. Jo link mile woh friend ko bhejein.

## Check
Kuch add karein, refresh aur logout/login karein. Data Supabase Table Editor mein bhi dikhna chahiye. Dosre account mein pehle ka private data nahi dikhna chahiye.
