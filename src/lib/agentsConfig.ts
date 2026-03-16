export let agentsConfig:any = {

 muryi:{
  provider:"openai",
  model:"gpt-4o-mini"
 },

 risea:{
  provider:"openai",
  model:"gpt-4o-mini"
 },

 menoa:{
  provider:"openai",
  model:"gpt-4o-mini"
 },

 ciel:{
  provider:"openai",
  model:"gpt-4o-mini"
 }

}

export function setAgentModel(agent:string,model:string){

 agentsConfig[agent].model = model

}

export function getAgentConfig(agent:string){

 return agentsConfig[agent]

}