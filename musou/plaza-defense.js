import {War as SideSevenWar} from 'dwg-original/src/game/war.js?native';
export * from 'dwg-original/src/game/war.js?native';

export class War extends SideSevenWar {
  begin(config) {
    const plaza = config?.fields?.PLAZA;
    if (plaza?.owner !== 'fed') return super.begin(config);
    // Leave the launch bay to the players. Federation patrols and their
    // reinforcements assemble outside its eastern wall throughout the mission.
    const fields = {...config.fields, PLAZA: {...plaza, post: [28, -35]}};
    return super.begin({...config, fields});
  }
}
