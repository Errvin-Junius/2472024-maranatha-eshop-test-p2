import { getMe, logoutMember, type MemberProfile } from '#lib/api.ts';

let profile = $state<MemberProfile | null>(null);
let checked = $state(false);

export const member = {
	get profile(): MemberProfile | null {
		return profile;
	},
	get checked(): boolean {
		return checked;
	},
	async refresh() {
		profile = await getMe();
		checked = true;
	},
	async logout() {
		await logoutMember();
		profile = null;
	}
};
