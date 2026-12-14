/*
 * BLS SERVICE — lead form configuration.
 *
 * formEndpoint: URL that receives booking requests as JSON (POST).
 *   Works with any service that accepts JSON: Formspree (https://formspree.io/f/XXXX),
 *   Web3Forms, Make/Zapier/n8n webhooks, a Google Apps Script web app, or your own
 *   backend that forwards to Telegram/CRM.
 *
 *   Payload: { name, phone, service, service_label, location, location_label,
 *              page, lang, form, utm_source, utm_medium, utm_campaign, utm_term, utm_content, ts }
 *
 * While formEndpoint is empty, the form does not lose the lead: after submit the
 * visitor gets one-tap buttons to send the same request by SMS or to call.
 */
window.BLS_CONFIG = {
  formEndpoint: '',
  // Extra fields some services require (e.g. Web3Forms "access_key")
  extraFields: {},
  // Number that receives SMS fallback requests
  smsPhone: '+380980093093',
};
