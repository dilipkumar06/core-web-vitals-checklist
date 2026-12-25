import { $, announce } from '../common.js';

const form = $('#enquiry');
const wanted = new URLSearchParams(location.search).get('service');
if ([...form.elements.service.options].some((o) => o.value === wanted)) form.elements.service.value = wanted;

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const v = Object.fromEntries(new FormData(form));
  const details = [['Name', v.name], ['Email', v.email], ['Website', v.website], ['Service', v.service], ['Budget', v.budget], ['Preferred contact', v.contact]]
    .filter(([, value]) => value.trim()).map(([label, value]) => `${label}: ${value.trim()}`);
  $('#message').value = ['Hello Dilip, I have a project enquiry.', '', ...details, '', v.description.trim()].join('\n');
  $('#prepared').hidden = false;
  $('#message').focus();
});

$('#copy').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText($('#message').value); announce('Copied. Nothing has been sent yet.'); } catch {
    $('#message').select();
    announce('Copy was blocked. The message is selected, so copy it with your keyboard.', true);
  }
});

// The button starts disabled: submitting before this script runs would put the visitor's details in the address.
$('button[type=submit]', form).disabled = false;
