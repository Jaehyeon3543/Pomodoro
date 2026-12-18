<script setup>
import AppIcon from './AppIcon.vue';
import AppButton from './AppButton.vue';
defineProps({ feedback: Object, busy: Boolean });
defineEmits(['acknowledge']);
</script>
<template>
  <section v-if="feedback" class="return-feedback panel" role="status" aria-label="학습 복귀 안내">
    <span class="tile"><AppIcon name="check" /></span>
    <div class="grow min-width"><h2>다시 이어온 집중을 응원해요</h2><p>{{ feedback.message }}</p><p class="muted wrap">{{ feedback.goalTitle }} · 이번 완료 기록도 차곡차곡 쌓였어요.</p></div>
    <AppButton variant="secondary" :disabled="busy" @click="$emit('acknowledge')">확인</AppButton>
  </section>
</template>
