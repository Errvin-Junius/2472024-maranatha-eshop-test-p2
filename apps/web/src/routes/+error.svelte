<script lang="ts">
	import { page } from '$app/state';
</script>

<div class="py-20 text-center">
	<h1 class="text-4xl font-bold">{page.status}</h1>
	<p class="mt-2 text-neutral-600">{page.error?.message ?? 'Terjadi kesalahan'}</p>
	<a href="/" class="mt-4 inline-block text-sm underline">Kembali ke Home</a>
</div>
