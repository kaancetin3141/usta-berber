#!/bin/bash
# Usta Berber — Kapsamlı smoke test
BASE="http://localhost:3000"
PASS=0; FAIL=0

check() {
  local name="$1"; local expected="$2"; local url="$3"; shift 3
  local code
  code=$(curl -s -o /dev/null -w "%{http_code}" "$@" "$url")
  if [ "$code" = "$expected" ]; then
    echo "PASS  $name ($code)"
    PASS=$((PASS+1))
  else
    echo "FAIL  $name — beklenen $expected, gelen $code"
    FAIL=$((FAIL+1))
  fi
}

echo "── Public sayfalar ──"
check "Ana sayfa" 200 "$BASE/"
check "Hizmetler" 200 "$BASE/hizmetler"
check "Portföy" 200 "$BASE/portfolyo"
check "Konum" 200 "$BASE/konum"
check "Giriş" 200 "$BASE/giris"
check "Kayıt" 200 "$BASE/kayit"
check "Randevu (girişsiz→302)" 307 "$BASE/randevu"
check "Hesabım (girişsiz→302)" 307 "$BASE/hesabim"
check "Panel (girişsiz→302)" 307 "$BASE/panel"
check "Manifest" 200 "$BASE/manifest.json"
check "SW" 200 "$BASE/sw.js"
check "İkon 192" 200 "$BASE/icons/icon-192.png"

echo ""
echo "── Public API'ler ──"
check "GET /api/services" 200 "$BASE/api/services"
check "GET /api/barbers" 200 "$BASE/api/barbers"
check "GET /api/portfolio" 200 "$BASE/api/portfolio"
check "GET /api/settings" 200 "$BASE/api/settings"
check "GET /api/auth/me (girişsiz)" 200 "$BASE/api/auth/me"

echo ""
echo "── Auth akışı (müşteri) ──"
JAR=/tmp/usta-customer.jar
rm -f $JAR
LOGIN=$(curl -s -c $JAR -X POST "$BASE/api/auth/login" -H "Content-Type: application/json" \
  -d '{"email":"burak@mail.com","password":"123456"}')
echo "Giriş: $LOGIN" | head -c 200; echo ""
check "Müşteri /hesabım" 200 "$BASE/hesabim" -b $JAR
check "Müşteri /randevu" 200 "$BASE/randevu" -b $JAR

echo ""
echo "── Availability + randevu oluşturma ──"
# Mehmet Usta'nın barberId'sini al
BARBERS=$(curl -s "$BASE/api/barbers")
BARBER_ID=$(echo "$BARBERS" | node -e "let d='';process.stdin.on('data',c=>d+=c).on('end',()=>{const j=JSON.parse(d);console.log(j.barbers[0].id)})")
SVC_ID=$(echo "$BARBERS" | node -e "let d='';process.stdin.on('data',c=>d+=c).on('end',()=>{const j=JSON.parse(d);console.log(j.barbers[0].services[0].id)})")
echo "Barber: $BARBER_ID, Service: $SVC_ID"

# Bugünden itibaren ilk müsait günü bul
DATE=""
for i in 0 1 2 3 4 5 6 7; do
  D=$(date -d "+$i day" +%F)
  SLOTS=$(curl -s "$BASE/api/availability?barberId=$BARBER_ID&serviceId=$SVC_ID&date=$D")
  COUNT=$(echo "$SLOTS" | node -e "let d='';process.stdin.on('data',c=>d+=c).on('end',()=>{console.log(JSON.parse(d).slots.length)})")
  if [ "$COUNT" -gt "0" ]; then DATE=$D; break; fi
done
echo "Müsait gün: $DATE (slot sayısı: $COUNT)"

if [ -n "$DATE" ]; then
  # İlk müsait slotu seç (test tekrar çalıştırılabilir olsun)
  SLOT=$(curl -s "$BASE/api/availability?barberId=$BARBER_ID&serviceId=$SVC_ID&date=$DATE" \
    | node -e "let d='';process.stdin.on('data',c=>d+=c).on('end',()=>{console.log(JSON.parse(d).slots[0]||'')})")
  echo "Seçilen slot: $SLOT"
  APPT=$(curl -s -b $JAR -X POST "$BASE/api/appointments" -H "Content-Type: application/json" \
    -d "{\"barberId\":\"$BARBER_ID\",\"serviceId\":\"$SVC_ID\",\"date\":\"$DATE\",\"startTime\":\"$SLOT\",\"notes\":\"Test randevusu\"}")
  echo "Randevu: $(echo $APPT | head -c 150)"
  APPT_ID=$(echo "$APPT" | node -e "let d='';process.stdin.on('data',c=>d+=c).on('end',()=>{const j=JSON.parse(d);console.log(j.appointment?.id||'')})")
  if [ -n "$APPT_ID" ]; then
    echo "PASS  Randevu oluşturuldu ($APPT_ID)"
    PASS=$((PASS+1))
    # müşteri kendi randevusunu iptal edebilir mi
    CANCEL=$(curl -s -o /dev/null -w "%{http_code}" -b $JAR -X PATCH "$BASE/api/appointments/$APPT_ID" \
      -H "Content-Type: application/json" -d '{"status":"CANCELLED"}')
    echo "$([ "$CANCEL" = "200" ] && echo PASS || echo FAIL)  Müşteri iptali ($CANCEL)"
    [ "$CANCEL" = "200" ] && PASS=$((PASS+1)) || FAIL=$((FAIL+1))
    # yetki dışı durum değişikliği reddedilmeli
    CODE=$(curl -s -o /dev/null -w "%{http_code}" -b $JAR -X PATCH "$BASE/api/appointments/$APPT_ID" \
      -H "Content-Type: application/json" -d '{"status":"COMPLETED"}')
    echo "$([ "$CODE" = "403" ] && echo PASS || echo FAIL)  Müşteri COMPLETED denemesi reddi ($CODE)"
    [ "$CODE" = "403" ] && PASS=$((PASS+1)) || FAIL=$((FAIL+1))
  else
    echo "FAIL  Randevu oluşturulamadı"; FAIL=$((FAIL+1))
  fi
fi

echo ""
echo "── Owner paneli ──"
OJAR=/tmp/usta-owner.jar
rm -f $OJAR
LOGIN=$(curl -s -c $OJAR -X POST "$BASE/api/auth/login" -H "Content-Type: application/json" \
  -d '{"email":"sahip@ustaberber.com","password":"123456"}')
echo "Owner giriş: $(echo $LOGIN | head -c 120)"
check "Owner /panel" 200 "$BASE/panel" -b $OJAR
check "Owner /panel/randevular" 200 "$BASE/panel/randevular" -b $OJAR
check "Owner /panel/hizmetler" 200 "$BASE/panel/hizmetler" -b $OJAR
check "Owner /panel/calisanlar" 200 "$BASE/panel/calisanlar" -b $OJAR
check "Owner /panel/musteriler" 200 "$BASE/panel/musteriler" -b $OJAR
check "Owner /panel/portfolyo" 200 "$BASE/panel/portfolyo" -b $OJAR
check "Owner /panel/ayarlar" 200 "$BASE/panel/ayarlar" -b $OJAR
check "GET /api/customers (owner)" 200 "$BASE/api/customers" -b $OJAR

echo ""
echo "── Berber (çalışan) paneli ──"
EJAR=/tmp/usta-employee.jar
rm -f $EJAR
LOGIN=$(curl -s -c $EJAR -X POST "$BASE/api/auth/login" -H "Content-Type: application/json" \
  -d '{"email":"mehmet@ustaberber.com","password":"123456"}')
echo "Berber giriş: $(echo $LOGIN | head -c 120)"
check "Berber /panel" 200 "$BASE/panel" -b $EJAR
check "Berber /panel/randevular" 200 "$BASE/panel/randevular" -b $EJAR
check "Berber /panel/musteriler" 200 "$BASE/panel/musteriler" -b $EJAR
# Berber OWNER-only sayfaya girememeli (redirect → 307)
check "Berber /panel/hizmetler engeli" 307 "$BASE/panel/hizmetler" -b $EJAR
check "Berber /panel/calisanlar engeli" 307 "$BASE/panel/calisanlar" -b $EJAR

echo ""
echo "── Yeni özellik: Yorumlar ──"
check "GET /api/reviews (public)" 200 "$BASE/api/reviews"
CODE=$(curl -s -o /dev/null -w "%{http_code}" -X POST "$BASE/api/reviews" \
  -H "Content-Type: application/json" -d '{"appointmentId":"x","rating":5}')
echo "$([ "$CODE" = "401" ] && echo PASS || echo FAIL)  Yorum yazmak için giriş gerekli ($CODE)"
[ "$CODE" = "401" ] && PASS=$((PASS+1)) || FAIL=$((FAIL+1))

# Burak'ın tamamlanmış ama henüz değerlendirilmemiş randevusunu bul
MYAPS=$(curl -s -b $JAR "$BASE/api/appointments")
MYREVIEWS=$(curl -s -b $JAR "$BASE/api/reviews?mine=1")
UNREVIEWED=$(node -e "
const appts = JSON.parse(process.argv[1]).appointments;
const reviewed = new Set(JSON.parse(process.argv[2]).reviews.map(r=>r.appointmentId).filter(Boolean));
const target = appts.find(a=>a.status==='COMPLETED' && !reviewed.has(a.id));
console.log(target?target.id:'');
" "$MYAPS" "$MYREVIEWS")
if [ -n "$UNREVIEWED" ]; then
  # İlk değerlendirme başarılı olmalı
  CODE=$(curl -s -o /dev/null -w "%{http_code}" -b $JAR -X POST "$BASE/api/reviews" \
    -H "Content-Type: application/json" -d "{\"appointmentId\":\"$UNREVIEWED\",\"rating\":5,\"comment\":\"Test yorumu\"}")
  echo "$([ "$CODE" = "201" ] && echo PASS || echo FAIL)  Tamamlanan randevuya yorum ($CODE)"
  [ "$CODE" = "201" ] && PASS=$((PASS+1)) || FAIL=$((FAIL+1))
  # Aynı randevuya ikinci yorum reddedilmeli (409)
  CODE=$(curl -s -o /dev/null -w "%{http_code}" -b $JAR -X POST "$BASE/api/reviews" \
    -H "Content-Type: application/json" -d "{\"appointmentId\":\"$UNREVIEWED\",\"rating\":1}")
  echo "$([ "$CODE" = "409" ] && echo PASS || echo FAIL)  Aynı randevuya ikinci yorum reddi ($CODE)"
  [ "$CODE" = "409" ] && PASS=$((PASS+1)) || FAIL=$((FAIL+1))
  # Yorumu gizle/göster (owner moderasyonu)
  REVIEW_ID=$(curl -s -b $JAR "$BASE/api/reviews?mine=1" | node -e "let d='';process.stdin.on('data',c=>d+=c).on('end',()=>{const j=JSON.parse(d);const r=j.reviews.find(x=>x.appointmentId==='$UNREVIEWED');console.log(r?r.id:'')})")
  if [ -n "$REVIEW_ID" ]; then
    CODE=$(curl -s -o /dev/null -w "%{http_code}" -b $OJAR -X PATCH "$BASE/api/reviews/$REVIEW_ID" \
      -H "Content-Type: application/json" -d '{"isHidden":true}')
    echo "$([ "$CODE" = "200" ] && echo PASS || echo FAIL)  Owner yorumu gizledi ($CODE)"
    [ "$CODE" = "200" ] && PASS=$((PASS+1)) || FAIL=$((FAIL+1))
    # Müşteri moderasyon yapamaz
    CODE=$(curl -s -o /dev/null -w "%{http_code}" -b $JAR -X PATCH "$BASE/api/reviews/$REVIEW_ID" \
      -H "Content-Type: application/json" -d '{"isHidden":false}')
    echo "$([ "$CODE" = "403" ] && echo PASS || echo FAIL)  Müşteri moderasyon denemesi reddi ($CODE)"
    [ "$CODE" = "403" ] && PASS=$((PASS+1)) || FAIL=$((FAIL+1))
    # Tekrar yayınla
    curl -s -o /dev/null -b $OJAR -X PATCH "$BASE/api/reviews/$REVIEW_ID" \
      -H "Content-Type: application/json" -d '{"isHidden":false}'
  fi
else
  echo "SKIP  Değerlendirilecek tamamlanmış randevu yok (tekrar çalıştırın)"
fi

echo ""
echo "── Yeni özellik: İzin günleri ──"
# Mehmet Usta'ya yarın için tam gün izin ekle, slotlar kapanmalı
TOMORROW=$(date -d "+1 day" +%F)
CODE=$(curl -s -o /dev/null -w "%{http_code}" -b $OJAR -X POST "$BASE/api/timeoffs" \
  -H "Content-Type: application/json" \
  -d "{\"barberId\":\"$BARBER_ID\",\"date\":\"$TOMORROW\",\"fullDay\":true,\"reason\":\"Test izni\"}")
echo "$([ "$CODE" = "201" ] && echo PASS || echo FAIL)  İzin günü ekleme ($CODE)"
[ "$CODE" = "201" ] && PASS=$((PASS+1)) || FAIL=$((FAIL+1))
SLOTS=$(curl -s "$BASE/api/availability?barberId=$BARBER_ID&serviceId=$SVC_ID&date=$TOMORROW")
COUNT=$(echo "$SLOTS" | node -e "let d='';process.stdin.on('data',c=>d+=c).on('end',()=>{console.log(JSON.parse(d).slots.length)})")
echo "$([ "$COUNT" = "0" ] && echo PASS || echo FAIL)  İzinli gün slotları kapalı ($COUNT slot)"
[ "$COUNT" = "0" ] && PASS=$((PASS+1)) || FAIL=$((FAIL+1))
# İzni kaldır, slotlar geri açılmalı
TO_ID=$(curl -s -b $OJAR "$BASE/api/timeoffs?barberId=$BARBER_ID" | node -e "let d='';process.stdin.on('data',c=>d+=c).on('end',()=>{const j=JSON.parse(d);const t=j.timeOffs.find(x=>x.date==='$TOMORROW');console.log(t?t.id:'')})")
if [ -n "$TO_ID" ]; then
  CODE=$(curl -s -o /dev/null -w "%{http_code}" -b $OJAR -X DELETE "$BASE/api/timeoffs/$TO_ID")
  echo "$([ "$CODE" = "200" ] && echo PASS || echo FAIL)  İzin kaldırma ($CODE)"
  [ "$CODE" = "200" ] && PASS=$((PASS+1)) || FAIL=$((FAIL+1))
  SLOTS2=$(curl -s "$BASE/api/availability?barberId=$BARBER_ID&serviceId=$SVC_ID&date=$TOMORROW" | node -e "let d='';process.stdin.on('data',c=>d+=c).on('end',()=>{console.log(JSON.parse(d).slots.length)})")
  [ "$SLOTS2" -gt "0" ] 2>/dev/null && { echo "PASS  İzin kalkınca slotlar açıldı ($SLOTS2)"; PASS=$((PASS+1)); } || { echo "FAIL  İzin kalkınca slotlar açıldı ($SLOTS2)"; FAIL=$((FAIL+1)); }
fi
# Müşteri izin ekleyemez
CODE=$(curl -s -o /dev/null -w "%{http_code}" -b $JAR -X POST "$BASE/api/timeoffs" \
  -H "Content-Type: application/json" -d "{\"barberId\":\"$BARBER_ID\",\"date\":\"$TOMORROW\",\"fullDay\":true}")
echo "$([ "$CODE" = "403" ] && echo PASS || echo FAIL)  Müşteri izin ekleme reddi ($CODE)"
[ "$CODE" = "403" ] && PASS=$((PASS+1)) || FAIL=$((FAIL+1))

echo ""
echo "── Yeni özellik: Bildirimler ──"
# Owner yeni randevu/ yorum bildirimi görmeli
NOTIFS=$(curl -s -b $OJAR "$BASE/api/notifications")
UNREAD=$(echo "$NOTIFS" | node -e "let d='';process.stdin.on('data',c=>d+=c).on('end',()=>{console.log(JSON.parse(d).unreadCount>0?'1':'0')})")
echo "$([ "$UNREAD" = "1" ] && echo PASS || echo FAIL)  Owner okunmamış bildirim görüyor"
[ "$UNREAD" = "1" ] && PASS=$((PASS+1)) || FAIL=$((FAIL+1))
# Tümünü okundu işaretle
CODE=$(curl -s -o /dev/null -w "%{http_code}" -b $OJAR -X POST "$BASE/api/notifications/read" \
  -H "Content-Type: application/json" -d '{"all":true}')
echo "$([ "$CODE" = "200" ] && echo PASS || echo FAIL)  Tümünü okundu işaretleme ($CODE)"
[ "$CODE" = "200" ] && PASS=$((PASS+1)) || FAIL=$((FAIL+1))
UNREAD2=$(curl -s -b $OJAR "$BASE/api/notifications" | node -e "let d='';process.stdin.on('data',c=>d+=c).on('end',()=>{console.log(JSON.parse(d).unreadCount)})")
echo "$([ "$UNREAD2" = "0" ] && echo PASS || echo FAIL)  Okunmamış sayısı sıfırlandı ($UNREAD2)"
[ "$UNREAD2" = "0" ] && PASS=$((PASS+1)) || FAIL=$((FAIL+1))
# Owner yorum sayfası erişimi
check "Owner /panel/yorumlar" 200 "$BASE/panel/yorumlar" -b $OJAR
check "Berber /panel/yorumlar engeli" 307 "$BASE/panel/yorumlar" -b $EJAR

echo ""
echo "── Yetki testleri ──"
# Müşteri owner API'sine erişemez
CODE=$(curl -s -o /dev/null -w "%{http_code}" -b $JAR -X POST "$BASE/api/services" \
  -H "Content-Type: application/json" -d '{"name":"Hack","durationMin":30,"price":1}')
echo "$([ "$CODE" = "403" ] && echo PASS || echo FAIL)  Müşteri hizmet eklemesi reddi ($CODE)"
[ "$CODE" = "403" ] && PASS=$((PASS+1)) || FAIL=$((FAIL+1))

# Yanlış şifre
CODE=$(curl -s -o /dev/null -w "%{http_code}" -X POST "$BASE/api/auth/login" \
  -H "Content-Type: application/json" -d '{"email":"sahip@ustaberber.com","password":"wrong"}')
echo "$([ "$CODE" = "401" ] && echo PASS || echo FAIL)  Yanlış şifre reddi ($CODE)"
[ "$CODE" = "401" ] && PASS=$((PASS+1)) || FAIL=$((FAIL+1))

echo ""
echo "════════════════════════════"
echo "SONUÇ: $PASS PASS / $FAIL FAIL"
