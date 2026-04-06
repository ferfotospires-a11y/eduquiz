const sounds = {
  select: 'https://assets.mixkit.co/active_storage/sfx/2571/2571-preview.mp3',
  next: 'https://assets.mixkit.co/active_storage/sfx/2568/2568-preview.mp3',
  success: 'https://assets.mixkit.co/active_storage/sfx/1435/1435-preview.mp3',
  error: 'https://assets.mixkit.co/active_storage/sfx/2572/2572-preview.mp3',
  complete: 'https://assets.mixkit.co/active_storage/sfx/2019/2019-preview.mp3',
  levelUp: 'https://assets.mixkit.co/active_storage/sfx/2018/2018-preview.mp3',
  notification: 'https://assets.mixkit.co/active_storage/sfx/2357/2357-preview.mp3',
  exit: 'https://assets.mixkit.co/active_storage/sfx/2569/2569-preview.mp3',
};

export const playSound = (type: keyof typeof sounds) => {
  const audio = new Audio(sounds[type]);
  audio.volume = 0.4;
  audio.play().catch(err => console.log('Audio play blocked or failed', err));
};
