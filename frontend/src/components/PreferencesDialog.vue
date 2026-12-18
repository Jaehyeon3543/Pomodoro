<script setup>
import { reactive, ref } from 'vue';
import AppDialog from './AppDialog.vue';
import AppButton from './AppButton.vue';
import DurationSetting from './DurationSetting.vue';
import AlarmSettings from './AlarmSettings.vue';
import { defaultPreferences, preferenceError } from '../services/preferences-model.js';
import { previewAlarm } from '../services/focus-alert.js';
const props=defineProps({preferences:Object,busy:Boolean,error:String});
const emit=defineEmits(['close','save']);
const draft=reactive({...props.preferences}),localError=ref('');
function save(){localError.value=preferenceError(draft);if(!localError.value)emit('save',{...draft});}
function reset(){Object.assign(draft,defaultPreferences());localError.value='';}
</script>
<template><AppDialog title="개인설정" :busy="busy" @close="emit('close')">
  <form class="form-stack" @submit.prevent="save">
    <p class="muted">계정에 저장되어 다른 기기에서도 사용할 수 있습니다. 시간 변경은 다음에 시작하는 집중·휴식부터 적용하며 진행 중 타이머는 바뀌지 않아요.</p>
    <fieldset class="focus-presets"><legend>집중 시간 빠른 선택</legend><div class="preset-options"><button v-for="minutes in [15,25,40,50]" :key="minutes" type="button" :aria-pressed="draft.focusMinutes === minutes" :class="{ selected: draft.focusMinutes === minutes }" :disabled="busy" @click="draft.focusMinutes = minutes">{{ minutes }}분</button></div><p class="muted">원하는 시간이 없으면 아래에 직접 입력하세요.</p></fieldset>
    <DurationSetting v-model="draft.focusMinutes" label="집중 시간 직접 입력" :max="180" :disabled="busy" />
    <DurationSetting v-model="draft.breakMinutes" label="휴식 시간" :max="60" :disabled="busy" />
    <AlarmSettings v-model:enabled="draft.alarmEnabled" v-model:volume="draft.alarmVolume" :disabled="busy" @preview="previewAlarm(draft)" />
    <p v-if="localError || error" class="alert" role="alert">{{ localError || error }}</p>
    <button type="button" class="text-button" :disabled="busy" @click="reset">기본값으로 되돌리기 (25분 / 5분)</button>
    <div class="actions"><AppButton variant="secondary" :disabled="busy" @click="emit('close')">취소</AppButton><AppButton type="submit" :disabled="busy">설정 저장</AppButton></div>
  </form>
</AppDialog></template>
