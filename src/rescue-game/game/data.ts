import type { Mode } from './types';
import type { Look } from './figure';

export interface LevelMeta {
  n: number;
  title: string;
  blurb: string;
  icon: string;
}

export const LEVELS: Record<Mode, LevelMeta[]> = {
  rescue: [
    { n: 1, title: 'Call for Help', blurb: 'Sound the alarm, alert the lifeguard and call 112.', icon: '📣' },
    { n: 2, title: 'Reach', blurb: 'Find the rescue pole and reach from dry ground.', icon: '🪝' },
    { n: 3, title: 'Throw', blurb: 'Grab the lifebuoy, aim and throw it to the target.', icon: '🛟' },
    { n: 4, title: 'Lifeguard Response', blurb: 'Watch a trained lifeguard perform a rescue.', icon: '🦺' },
    { n: 5, title: "Don't Be a Hero", blurb: 'Stay on deck, raise the alarm and get help.', icon: '🛑' },
  ],
  self: [
    { n: 1, title: 'Stay Calm', blurb: 'See how panic wastes energy — then calm down.', icon: '🧘' },
    { n: 2, title: 'Back Float', blurb: 'Watch the float in slow motion and spin the camera.', icon: '🏊' },
    { n: 3, title: 'Breathe & Rest', blurb: 'Follow the breathing guide while floating.', icon: '🌬️' },
    { n: 4, title: 'Move to Safety', blurb: 'Look around, find the nearest wall and hold on.', icon: '🧱' },
    { n: 5, title: 'Get Out Safely', blurb: 'Use the ladder, sit on the deck and tell a coach.', icon: '🪜' },
  ],
};

export const MODE_INFO: Record<Mode, { name: string; blurb: string; icon: string }> = {
  rescue: { name: 'Rescue Mission', blurb: 'Learn how to help from dry land.', icon: '🛟' },
  self: { name: 'Self-Rescue Adventure', blurb: 'Learn what to do if YOU get into trouble.', icon: '🏊' },
};

export type Char = Look & { name: string };

export const CHARS: Char[] = [
  { name: 'Splash', color: '#1e88e5', dark: '#0d47a1', accent: '#ffd23f', hat: 'cap' },
  { name: 'Sunny', color: '#ffb300', dark: '#c77800', accent: '#1e88e5', hat: 'goggles' },
  { name: 'Wave', color: '#00bfa5', dark: '#00796b', accent: '#ff7a1a', hat: 'pony' },
  { name: 'Flash', color: '#8e5cf0', dark: '#5a32b4', accent: '#ffd23f', hat: 'band' },
];

export const LOOK_SWIMMER: Look = { color: '#ef5350', dark: '#b71c1c', accent: '#ffffff', hat: 'none' };
export const LOOK_GUARD: Look = { color: '#ff5252', dark: '#c62828', accent: '#ffeb3b', hat: 'cap', whistle: true };
export const LOOK_MEDIC: Look = { color: '#43a047', dark: '#1b5e20', accent: '#ffffff', hat: 'cap' };
export const LOOK_COACH: Look = { color: '#37474f', dark: '#1c262b', accent: '#ffd23f', hat: 'cap', whistle: true };

export interface Achievement {
  id: string;
  title: string;
  desc: string;
  icon: string;
}

export const ACHIEVEMENTS: Achievement[] = [
  { id: 'first_alert', title: 'First Alert', desc: 'Complete Rescue Mission: Call for Help.', icon: '📣' },
  { id: 'reach_out', title: 'Reach Out', desc: 'Complete Rescue Mission: Reach.', icon: '🪝' },
  { id: 'good_throw', title: 'Straight Thrower', desc: 'Land the lifebuoy on target with your first throw.', icon: '🎯' },
  { id: 'watcher', title: 'Eyes on the Pro', desc: 'Watch the lifeguard response from start to finish.', icon: '👀' },
  { id: 'cool_head', title: 'Cool Head', desc: "Finish Don't Be a Hero without entering the water.", icon: '🧊' },
  { id: 'rescue_grad', title: 'Rescue Mission Graduate', desc: 'Complete all five Rescue Mission levels.', icon: '🎓' },
  { id: 'calm', title: 'Keep Calm', desc: 'Complete Self-Rescue: Stay Calm.', icon: '🧘' },
  { id: 'floater', title: 'Floating Star', desc: 'Complete Self-Rescue: Back Float.', icon: '⭐' },
  { id: 'breather', title: 'Easy Breather', desc: 'Complete Self-Rescue: Breathe & Rest.', icon: '🌬️' },
  { id: 'wall_finder', title: 'Wall Finder', desc: 'Complete Self-Rescue: Move to Safety.', icon: '🧱' },
  { id: 'safe_exit', title: 'Safe Exit', desc: 'Complete Self-Rescue: Get Out Safely.', icon: '🪜' },
  { id: 'self_grad', title: 'Self-Rescue Graduate', desc: 'Complete all five Self-Rescue levels.', icon: '🏅' },
  { id: 'xp_300', title: 'XP Collector', desc: 'Earn 300 XP in total.', icon: '💎' },
  { id: 'xp_800', title: 'XP Master', desc: 'Earn 800 XP in total.', icon: '👑' },
];
