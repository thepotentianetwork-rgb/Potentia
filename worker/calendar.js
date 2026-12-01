/* STAGES THAT HAPPEN AT THE CUSTOMER'S PLACE.
 *
 * Used by the build-schedule message so shop and materials days do not say
 * "at your place". Google Calendar invites were removed: customers now see
 * their dates on the portal instead.
 *
 * Listing the site days (rather than "everything except shop") means a new
 * stage defaults to off-site. A missing "at your place" is noticed by the
 * crew; a wrong one is noticed by the customer standing outside.
 */
const CAL_ON_SITE = ['prep', 'pour', 'gravel', 'shed', 'concrete'];

export function isOnSite(item) {
  return CAL_ON_SITE.indexOf(item) !== -1;
}
