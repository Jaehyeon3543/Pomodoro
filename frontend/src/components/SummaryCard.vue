<script setup>
import AppIcon from './AppIcon.vue';
defineProps({ summary: Object });
</script>
<template><section class="panel summary-panel"><h2><AppIcon name="layers" /> 나의 학습 성취</h2><dl class="stats"><div><dt>누적 집중</dt><dd class="stat-count">{{ summary?.completedSessionCount ?? 0 }}<span>회</span></dd></div><div><dt>마지막 완료 · KST</dt><dd>{{ summary?.lastCompletedDateKst || '기록 없음' }}</dd></div></dl></section></template>
