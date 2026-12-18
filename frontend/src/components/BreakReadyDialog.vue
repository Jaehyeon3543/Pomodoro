<script setup>
import AppDialog from './AppDialog.vue';
import AppButton from './AppButton.vue';
defineProps({rest:Object,busy:Boolean,error:String,focusMinutes:Number});
defineEmits(['continue','stop']);
</script>
<template><AppDialog title="휴식이 끝났어요" :busy="busy" @close="$emit('stop')"><p class="wrap">{{ rest.goalTitle }}에서 다음 {{ focusMinutes }}분 집중을 이어갈까요?</p><p class="muted">시작을 선택하면 같은 목표로 새 집중을 시작합니다. 보관한 목표라면 먼저 재활성화하거나 여기서 마칠 수 있어요.</p><p v-if="error" role="alert" class="alert">{{ error }}</p><div class="actions wrap-row"><AppButton variant="secondary" :disabled="busy" @click="$emit('stop')">아니요, 마치기</AppButton><AppButton :disabled="busy" @click="$emit('continue')">다음 집중 시작</AppButton></div></AppDialog></template>
