<script setup>
import { ref, onMounted } from 'vue';
import { api, formatTime } from '../services/api.js';
import AppDialog from './AppDialog.vue';
import AppButton from './AppButton.vue';
const emit=defineEmits(['close','settings','error']);
const data=ref(null),loading=ref(true),error=ref('');
async function load(){
  loading.value=true;error.value='';
  try{data.value=await api('/account/profile');}
  catch(e){error.value=e.message;if(e.status===401)emit('error',e);}
  finally{loading.value=false;}
}
onMounted(load);
</script>
<template><AppDialog title="사용자 정보" @close="emit('close')">
  <p v-if="loading" role="status" class="muted">사용자 정보를 불러오는 중…</p>
  <p v-else-if="error" class="alert" role="alert">{{ error }} <button class="text-button" @click="load">다시 조회</button></p>
  <dl v-else-if="data" class="profile-details"><div><dt>아이디</dt><dd>{{ data.username }}</dd></div><div><dt>가입 시각 · KST</dt><dd>{{ formatTime(data.createdAt) }}</dd></div><div><dt>누적 완료</dt><dd>{{ data.completedSessionCount }}회 · {{ data.focusMinutes }}분</dd></div><div><dt>마지막 완료 · KST</dt><dd>{{ formatTime(data.lastCompletedAt) }}</dd></div></dl>
  <div class="actions"><AppButton variant="secondary" @click="emit('close')">닫기</AppButton><AppButton @click="emit('settings')">개인설정</AppButton></div>
</AppDialog></template>
