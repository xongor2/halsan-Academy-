export async function saveBilling(db, accountId, value) {
  await db.execute(`INSERT INTO account_billing_info(account_id,full_name,country,city) VALUES(?,?,?,?)
    ON DUPLICATE KEY UPDATE full_name=VALUES(full_name),country=VALUES(country),city=VALUES(city)`,[accountId,value.fullName.trim(),value.country.trim(),value.city.trim()]);
}
