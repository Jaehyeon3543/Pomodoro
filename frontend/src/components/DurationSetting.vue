<script setup>
defineProps({label:String,modelValue:Number,max:Number,disabled:Boolean});
defineEmits(['update:modelValue']);
</script>
<template><label class="duration-setting">{{ label }}<span class="row"><input type="number" inputmode="numeric" min="1" :max="max" step="1" :value="modelValue" :disabled="disabled" @input="$emit('update:modelValue', $event.target.value === '' ? NaN : Number($event.target.value))" /><span>분</span></span><small>1~{{ max }}분</small></label></template>
