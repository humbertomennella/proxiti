(() => {
  "use strict";
  const form=document.querySelector("#pre-diagnostico-form");
  if(!form)return;
  const status=document.querySelector("#triage-status");
  const cfg=window.PROXITI_SUPPORT;
  const endpoint=cfg?.url+"/functions/v1/proxiti-support";
  const tell=(msg)=>{if(status)status.textContent=msg;};
  const perfilInput=form.querySelector('input[name="perfil"]');
  /* Seletor Empresa/Casa: em casa, os campos da empresa somem e deixam de ser
     obrigatórios, e os rótulos/placeholders dos campos compartilhados passam a
     falar de casa (aprovado por Humberto em 2026-12-06, opção A: o campo de
     computadores continua visível para Casa, como "Quantos computadores em casa"). */
  function updatePublico(){
    const casa=form.querySelector('input[name="publico"]:checked')?.value==="casa";
    form.querySelectorAll('[data-publico="empresa"]').forEach(el=>{el.hidden=casa;el.classList.toggle("field-hidden",casa);});
    form.querySelectorAll("[data-label-empresa]").forEach(el=>{el.textContent=casa?el.dataset.labelCasa:el.dataset.labelEmpresa;});
    form.querySelectorAll("[data-placeholder-empresa]").forEach(el=>{el.placeholder=casa?el.dataset.placeholderCasa:el.dataset.placeholderEmpresa;});
    for(const id of ["empresa","cargo"]){
      const field=form.querySelector("#"+id);
      if(field)field.required=!casa;
    }
    if(perfilInput)perfilInput.value=casa?"Usuário doméstico":"Micro ou pequeno negócio";
  }
  form.querySelectorAll('input[name="publico"]').forEach(r=>r.addEventListener("change",updatePublico));
  updatePublico();
  function storage(){
    for(const getStorage of [()=>window.localStorage,()=>window.sessionStorage]){
      try{const item=getStorage();item.setItem("__proxiti_storage_check","1");item.removeItem("__proxiti_storage_check");return item;}
      catch{/* tenta armazenamento de sessão */}
    }
    return null;
  }
  form.addEventListener("submit",async event=>{
    event.preventDefault();
    if(!form.reportValidity())return;
    const stash=storage();
    const data=new FormData(form),send=form.querySelector('button[type="submit"]');
    if(!cfg?.url||!cfg?.publishableKey){tell("Sistema temporariamente indisponível. Entre em contato por e-mail.");return;}
    const isCasa=String(data.get("publico")||"empresa")==="casa";
    const body={
      action:"create",source:"form",
      name:String(data.get("nome")||"").trim(),email:String(data.get("email")||"").trim(),
      phone:String(data.get("telefone")||"").trim(),company_website:String(data.get("company_website")||""),
      customer_type:isCasa?"Usuário doméstico":"Micro ou pequeno negócio",service_type:String(data.get("area")||""),
      impact:String(data.get("impacto")||""),subject:isCasa?"Checkup em casa: "+String(data.get("area")||"Gestão de TI"):"Checkup B2B: "+String(data.get("empresa")||"Empresa")+" — "+String(data.get("area")||"Gestão de TI"),
      description:isCasa
        ?"Perfil: Usuário doméstico\nPrincipal necessidade: "+String(data.get("area")||"")+"\nComputadores em casa: "+String(data.get("equipamento")||"Não informado")+"\nImpacto: "+String(data.get("impacto")||"")+"\n\nContexto:\n"+String(data.get("sintoma")||"").trim()
        :"Perfil: Micro ou pequeno negócio\nEmpresa: "+String(data.get("empresa")||"Não informada")+"\nCargo: "+String(data.get("cargo")||"Não informado")+"\nEstações de trabalho: "+String(data.get("equipamento")||"Não informado")+"\nImpacto: "+String(data.get("impacto")||"")+"\n\nContexto:\n"+String(data.get("sintoma")||"").trim(),
      privacy_accepted:data.get("privacidade")==="on"
    };
    send.disabled=true;tell("Registrando sua solicitação com segurança…");
    try{
      const response=await fetch(endpoint,{
        method:"POST",
        headers:{
          accept:"application/json",
          "content-type":"application/json",
          apikey:cfg.publishableKey
        },
        body:JSON.stringify(body)
      });
      const responseText=await response.text();
      let result=null;
      try{result=JSON.parse(responseText);}catch{/* resposta não JSON: erro tratado abaixo */}
      if(!response.ok)
        throw new Error(result?.error||"Serviço indisponível (HTTP "+response.status+").");
      if(!result?.id||!result?.access_token)
        throw new Error(result?.error||"Resposta inválida ao registrar o atendimento.");
      if(stash){
        try{stash.setItem("proxiti_ticket_"+result.id,JSON.stringify({token:result.access_token,savedAt:Date.now()}));}
        catch{ /* O registro remoto não deve falhar por restrições de armazenamento local. */ }
      }
      tell("Solicitação "+(isCasa?"para casa":"comercial")+" registrada — chamado #"+result.reference+". Guarde esse número: ainda não enviamos confirmação nem aviso por e-mail, então acompanhe pelo WhatsApp ou pelo portal Minha PROXITI. Quem responde é o Humberto, sozinho: ele trabalha em outro turno das 13h às 21h50 (folgas quarta e sexta). Mensagem enviada de manhã costuma ter retorno no mesmo dia; durante o turno, o retorno vem no próximo período fora dele. Para agilizar, continue no WhatsApp, o canal principal:");
      const commercialMessage=isCasa?[
        "Olá! Solicitei uma avaliação inicial de TI da Proxiti para minha casa.",
        "Responsável: "+String(data.get("nome")||""),
        "Principal necessidade: "+String(data.get("area")||""),
        "Referência da solicitação: "+String(result.reference||"")
      ].join("\n"):[
        "Olá! Solicitei uma avaliação inicial de TI da Proxiti.",
        "Empresa: "+String(data.get("empresa")||""),
        "Responsável: "+String(data.get("nome")||"")+" ("+String(data.get("cargo")||"")+")",
        "Estações: "+String(data.get("equipamento")||""),
        "Principal necessidade: "+String(data.get("area")||""),
        "Referência da solicitação: "+String(result.reference||"")
      ].join("\n");
      let whatsappLink=form.querySelector("#triage-whatsapp");
      if(!whatsappLink){
        whatsappLink=document.createElement("a");
        whatsappLink.id="triage-whatsapp";
        whatsappLink.className="button button-secondary";
        whatsappLink.target="_blank";whatsappLink.rel="noopener noreferrer";
        whatsappLink.textContent="Continuar no WhatsApp";
        status.after(whatsappLink);
      }
      whatsappLink.href="https://wa.me/554188235598?text="+encodeURIComponent(commercialMessage);
      form.reset();updatePublico();
    }catch(error){
      tell((error.message||"Falha de conexão.")+
        " Se necessário, utilize o e-mail de contato exibido no rodapé.");
    }finally{send.disabled=false;}
  });
})();
