<script setup>
import FocusTimer from './FocusTimer.vue';
import BreakTimer from './BreakTimer.vue';
defineProps({goal:Object,session:Object,rest:Object,now:Number,busy:Boolean,full:Boolean,focusMinutes:Number});
defineEmits(['start','cancel','complete','expand','stop-break','continue-break']);
</script>
<template><BreakTimer v-if="rest" :rest="rest" :now="now" :busy="busy" :full="full" @stop="$emit('stop-break')" @continue="$emit('continue-break')" @expand="$emit('expand')" /><FocusTimer v-else :goal="goal" :session="session" :now="now" :busy="busy" :full="full" :focus-minutes="focusMinutes" @start="$emit('start')" @cancel="$emit('cancel')" @complete="$emit('complete')" @expand="$emit('expand')" /></template>
