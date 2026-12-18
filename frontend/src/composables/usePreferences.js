import { ref, watch } from 'vue';
import { defaultPreferences } from '../services/preferences-model.js';
import { setAlarmPreferences } from '../services/alarm-preferences.js';
export function usePreferences() {
  const preferences=ref(defaultPreferences());
  watch(preferences,value=>setAlarmPreferences(value),{immediate:true,deep:true});
  function resetPreferences(){preferences.value=defaultPreferences();}
  return {preferences,resetPreferences};
}
