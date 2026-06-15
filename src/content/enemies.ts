import type { EnemyTypeDef } from "../engine/model";

/** Reusable predefined enemy identities. Zone rules provide local stat/reward ranges. */
export const enemyTypes: EnemyTypeDef[] = [
	{ id: "dust-wisp", name: "Dust Wisp", archetype: "grunt", role: "grunt" },
	{ id: "pebble-imp", name: "Pebble Imp", archetype: "grunt", role: "grunt" },
	{ id: "cave-darter", name: "Cave Darter", archetype: "skirmisher", role: "skirmisher" },
	{ id: "stone-knuckle", name: "Stone Knuckle", archetype: "brute", role: "brute" },
	{ id: "grave-moth", name: "Grave Moth", archetype: "grunt", role: "grunt" },
	{ id: "hollow-sentinel", name: "Hollow Sentinel", archetype: "grunt", role: "grunt" },
	{ id: "stone-warden", name: "Stone Warden", archetype: "brute", role: "brute" },
	{ id: "ash-crawler", name: "Ash Crawler", archetype: "grunt", role: "grunt" },
	{ id: "ember-darter", name: "Ember Darter", archetype: "skirmisher", role: "skirmisher" },
	{ id: "slag-brute", name: "Slag Brute", archetype: "brute", role: "brute" },
	{ id: "cinder-shade", name: "Cinder Shade", archetype: "grunt", role: "grunt" },
	{ id: "slag-warden", name: "Slag Warden", archetype: "brute", role: "brute" },
	{ id: "echo-wraith", name: "Echo Wraith", archetype: "skirmisher", role: "skirmisher" },
	{ id: "resonant-hulk", name: "Resonant Hulk", archetype: "brute", role: "brute" },
	{ id: "hollow-choir", name: "Hollow Choir", archetype: "grunt", role: "grunt" },
	{ id: "apex-warden", name: "Apex Warden", archetype: "brute", role: "brute" },
];
