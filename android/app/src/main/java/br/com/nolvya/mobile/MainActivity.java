package br.com.nolvya.mobile;

import android.app.*;
import android.os.Bundle;
import android.graphics.*;
import android.graphics.drawable.GradientDrawable;
import android.text.InputType;
import android.text.Html;
import android.view.*;
import android.widget.*;
import org.json.*;
import java.util.*;
import java.util.concurrent.*;
import java.text.SimpleDateFormat;

public class MainActivity extends Activity {
    private final int BG=Color.rgb(9,14,23), SURFACE=Color.rgb(18,26,39), TEXT=Color.rgb(239,245,251), MUTED=Color.rgb(150,168,185), GREEN=Color.rgb(83,229,177);
    private NativeApi api;
    private final ExecutorService worker=Executors.newSingleThreadExecutor();
    private JSONObject session=new JSONObject(), state=new JSONObject();
    private String csrf="", page="home", filter="";
    private int version=0;
    private boolean busy=false, authenticated=false;
    private LinearLayout root, content;
    private TextView connection;
    private ProgressBar progress;
    private final String[] statusCodes={"Backlog","Planned","In Progress","Blocked","Done"};
    private final String[] statusLabels={"Na fila","Planejada","Em andamento","Bloqueada","Concluída"};
    private final Map<String,String> titles=new LinkedHashMap<>();
    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        getWindow().setStatusBarColor(BG); getWindow().setNavigationBarColor(SURFACE);
        getWindow().setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE);
        titles.put("tasks","Tarefas"); titles.put("projects","Projetos"); titles.put("bills","Contas");
        titles.put("goals","Objetivos"); titles.put("ideas","Ideias"); titles.put("documents","Documentos");
        titles.put("people","Pessoas"); titles.put("decisions","Decisões"); titles.put("calendar","Agenda");
        titles.put("files","Arquivos"); titles.put("events","Atividade"); titles.put("constellations","Constelações");
        api=new NativeApi(getApplicationContext());
        loading(); refresh();
    }
    private int dp(float n){return Math.round(n*getResources().getDisplayMetrics().density);}
    private GradientDrawable background(int color,int radius) {
        GradientDrawable d=new GradientDrawable(); d.setColor(color); d.setCornerRadius(dp(radius)); return d;
    }
    private LinearLayout column(){LinearLayout l=new LinearLayout(this);l.setOrientation(1);return l;}
    private TextView text(String s,int size,int color,boolean bold) {
        TextView v=new TextView(this);v.setText(s);v.setTextColor(color);v.setTextSize(size);
        if(bold)v.setTypeface(android.graphics.Typeface.create("sans-serif-medium",0));
        v.setLineSpacing(dp(3),1);return v;
    }
    private void gap(LinearLayout l,int size){View v=new View(this);l.addView(v,new LinearLayout.LayoutParams(1,dp(size)));}
    private TextView button(String label,boolean primary,Runnable click) {
        TextView b=text(label,15,primary?BG:TEXT,true); b.setGravity(Gravity.CENTER);b.setPadding(dp(16),dp(14),dp(16),dp(14));
        b.setBackground(background(primary?GREEN:Color.rgb(33,44,59),16));b.setMinHeight(dp(50));
        b.setOnClickListener(v->{if(!busy)click.run();});return b;
    }
    private void shell(boolean navigation) {
        root=column();root.setBackgroundColor(BG);
        root.setOnApplyWindowInsetsListener((v,insets)->{
            root.setPadding(insets.getSystemWindowInsetLeft(),insets.getSystemWindowInsetTop(),insets.getSystemWindowInsetRight(),insets.getSystemWindowInsetBottom());return insets.consumeSystemWindowInsets();
        });
        LinearLayout head=new LinearLayout(this);head.setGravity(Gravity.CENTER_VERTICAL);head.setPadding(dp(22),dp(15),dp(18),dp(10));
        Icon brand=new Icon(5,GREEN);head.addView(brand,new LinearLayout.LayoutParams(dp(28),dp(28)));
        TextView name=text("  Nolvya One",19,TEXT,true);head.addView(name,new LinearLayout.LayoutParams(0,-2,1));
        if(navigation){ TextView reload=text("↻",27,GREEN,false);reload.setGravity(Gravity.CENTER);reload.setContentDescription("Atualizar dados");reload.setOnClickListener(v->{if(!busy)refresh();});head.addView(reload,new LinearLayout.LayoutParams(dp(48),dp(48))); }
        root.addView(head);
        progress=new ProgressBar(this,null,android.R.attr.progressBarStyleHorizontal);progress.setIndeterminate(true);progress.setVisibility(busy?View.VISIBLE:View.GONE);root.addView(progress,new LinearLayout.LayoutParams(-1,dp(2)));
        ScrollView scroll=new ScrollView(this);scroll.setFillViewport(true);scroll.setClipToPadding(false);
        content=column();content.setPadding(dp(22),dp(18),dp(22),dp(24));scroll.addView(content);
        root.addView(scroll,new LinearLayout.LayoutParams(-1,0,1));
        if(navigation) {
            LinearLayout nav=new LinearLayout(this);nav.setBackgroundColor(SURFACE);nav.setPadding(dp(8),dp(8),dp(8),dp(8));
            String[] keys={"home","tasks","projects","bills","more"},labels={"Início","Tarefas","Projetos","Contas","Mais"};
            for(int i=0;i<keys.length;i++){
                final String key=keys[i];boolean active=page.equals(key)||(key.equals("more")&&!Arrays.asList(keys).contains(page));
                LinearLayout item=column();item.setGravity(Gravity.CENTER);item.setMinimumHeight(dp(60));
                if(active)item.setBackground(background(Color.rgb(26,61,53),16));
                item.addView(new Icon(i,active?GREEN:MUTED),new LinearLayout.LayoutParams(dp(24),dp(24)));gap(item,5);
                item.addView(text(labels[i],11,active?GREEN:MUTED,active));
                item.setContentDescription(labels[i]);item.setOnClickListener(v->{if(!busy){page=key;filter="";render();}});
                nav.addView(item,new LinearLayout.LayoutParams(0,-2,1));
            }
            root.addView(nav);
        }
        setContentView(root);
    }
    private void heading(String eyebrow,String title,String sub) {
        content.addView(text(eyebrow.toUpperCase(new Locale("pt","BR")),11,GREEN,true));gap(content,8);
        content.addView(text(title,29,TEXT,true));gap(content,8);
        content.addView(text(sub,14,MUTED,false));gap(content,24);
    }
    private LinearLayout card() {
        LinearLayout box=column();box.setPadding(dp(18),dp(18),dp(18),dp(18));box.setBackground(background(SURFACE,20));
        LinearLayout.LayoutParams lp=new LinearLayout.LayoutParams(-1,-2);lp.bottomMargin=dp(12);content.addView(box,lp);return box;
    }
    private void loading(){shell(false);heading("Seu espaço conectado","Preparando seu espaço","Conectando ao Nolvya One…");}
    interface Job{JSONObject run()throws Exception;}
    interface Done{void accept(JSONObject result)throws Exception;}
    private void run(Job job,Done done) {
        if(busy)return;busy=true;if(progress!=null)progress.setVisibility(View.VISIBLE);
        worker.execute(()->{
            try{JSONObject result=job.run();runOnUiThread(()->{
                if(isFinishing()||isDestroyed())return;busy=false;if(progress!=null)progress.setVisibility(View.GONE);
                try{done.accept(result);}catch(Exception e){message("Não foi possível exibir os dados.");}
            });}
            catch(Exception e){runOnUiThread(()->{
                if(isFinishing()||isDestroyed())return;busy=false;if(progress!=null)progress.setVisibility(View.GONE);
                String error=e instanceof NativeApi.Failure?e.getMessage():"Não foi possível conectar. Confira sua conexão e tente novamente.";
                if(e instanceof NativeApi.Failure&&((NativeApi.Failure)e).status==401){authenticated=false;api.clear();login(error);}
                else if(!authenticated){offline(error);}
                else message(error);
            });}
        });
    }
    private void refresh(){run(()->api.request("/api/mobile.php",null),this::acceptSession);}
    private void acceptSession(JSONObject result)throws Exception {
        csrf=result.optString("csrf");authenticated=result.optBoolean("authenticated");
        if(!authenticated){login("");return;}
        session=result;version=result.optInt("workspaceVersion");
        state=result.optJSONObject("workspaceState");
        if(state==null)state=seed();
        render();
    }
    private void offline(String error) {
        shell(false);heading("Conexão","Vamos tentar novamente",error);
        content.addView(button("Reconectar",true,this::refresh));
    }
    private EditText input(LinearLayout parent,String label,String value,int type) {
        parent.addView(text(label,13,MUTED,true));gap(parent,8);
        EditText e=new EditText(this);e.setTextColor(TEXT);e.setHintTextColor(MUTED);e.setTextSize(16);e.setInputType(type);
        e.setText(value);e.setPadding(dp(14),dp(12),dp(14),dp(12));e.setBackground(background(Color.rgb(27,38,52),12));
        parent.addView(e,new LinearLayout.LayoutParams(-1,-2));gap(parent,18);return e;
    }
    private void login(String error) {
        shell(false);heading("One Mobile","Seu mundo,\nna sua mão.","Entre com a mesma conta que você usa no Nolvya One.");
        LinearLayout box=card();
        EditText email=input(box,"E-mail","",InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_VARIATION_EMAIL_ADDRESS);
        EditText pass=input(box,"Senha","",InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_VARIATION_PASSWORD);
        if(!error.isEmpty()){box.addView(text(error,13,Color.rgb(255,150,150),false));gap(box,12);}
        box.addView(button("Entrar no meu espaço",true,()->{
            String address=email.getText().toString().trim(),password=pass.getText().toString();
            if(address.isEmpty()||password.isEmpty()){message("Preencha e-mail e senha.");return;}
            run(()->{
                JSONObject start=api.request("/api/mobile.php",null);
                JSONObject request=new JSONObject();request.put("csrf",start.getString("csrf"));request.put("email",address);request.put("password",password);
                return api.request("/api/mobile.php",request);
            },this::acceptSession);
        }));
        gap(content,16);content.addView(text("Seus dados ficam sincronizados com o seu workspace.",13,MUTED,false));
    }
    private void render() {
        shell(true);
        if(page.equals("home"))home();
        else if(page.equals("more"))more();
        else listing(page);
    }
    private JSONArray items(String collection){JSONArray a=state.optJSONArray(collection);return a==null?new JSONArray():a;}
    private boolean visible(JSONObject o){return o!=null&&!o.optBoolean("archived");}
    private String label(JSONObject o){return o.optString("name",o.optString("title",o.optString("description","Sem título")));}
    private String plain(String s){return Html.fromHtml(s,Html.FROM_HTML_MODE_LEGACY).toString();}
    private String status(String s){for(int i=0;i<statusCodes.length;i++)if(statusCodes[i].equals(s))return statusLabels[i];return s.equals("Active")?"Ativo":s;}
    private int count(String key){int n=0;JSONArray a=items(key);for(int i=0;i<a.length();i++)if(visible(a.optJSONObject(i)))n++;return n;}
    private void home() {
        String name=session.optJSONObject("user").optString("name","").trim().split(" ")[0];
        heading("Seu dia, com clareza","Olá, "+name+".","Tudo que importa no seu espaço.");
        LinearLayout hero=card();hero.setBackground(new GradientDrawable(GradientDrawable.Orientation.TL_BR,new int[]{Color.rgb(23,61,56),Color.rgb(21,31,49)}));
        hero.addView(text("SEU WORKSPACE",11,GREEN,true));gap(hero,10);
        hero.addView(text(session.optJSONObject("workspace").optString("name","Meu espaço"),22,TEXT,true));gap(hero,14);
        hero.addView(text(count("projects")+" projetos  ·  "+count("tasks")+" tarefas",15,TEXT,false));
        gap(hero,18);hero.addView(button("+ Nova tarefa",true,()->edit("tasks",null)));
        gap(content,10);content.addView(text("Para acompanhar",20,TEXT,true));gap(content,14);
        JSONArray tasks=items("tasks");int shown=0;
        for(int i=0;i<tasks.length()&&shown<4;i++){JSONObject o=tasks.optJSONObject(i);if(visible(o)&&!o.optString("status").equals("Done")){row("tasks",o);shown++;}}
        if(shown==0){LinearLayout c=card();c.addView(text("Tudo em dia",17,TEXT,true));gap(c,6);c.addView(text("Suas próximas tarefas aparecerão aqui.",14,MUTED,false));}
        content.addView(button("Ver todas as tarefas",false,()->{page="tasks";render();}));
        gap(content,24);content.addView(text("Próximas contas",20,TEXT,true));gap(content,14);
        JSONArray bills=items("bills");shown=0;
        for(int i=0;i<bills.length()&&shown<3;i++){JSONObject b=bills.optJSONObject(i);if(b!=null&&!b.optBoolean("paid")){row("bills",b);shown++;}}
        if(shown==0)content.addView(text("Nenhuma conta em aberto.",14,MUTED,false));
    }
    private void listing(String key) {
        heading("Meu espaço",titles.getOrDefault(key,key),count(key)+" registros no workspace");
        if(Arrays.asList("tasks","projects","bills","goals","ideas").contains(key)&&canWrite()){
            content.addView(button("+ Adicionar",true,()->edit(key,null)));gap(content,18);
        }
        JSONArray a=items(key);int shown=0;
        for(int i=0;i<a.length();i++){JSONObject o=a.optJSONObject(i);if(visible(o)){row(key,o);shown++;}}
        if(shown==0){LinearLayout box=card();box.addView(text("Um espaço para começar",19,TEXT,true));gap(box,8);box.addView(text("Seus registros aparecerão aqui assim que forem adicionados.",14,MUTED,false));}
    }
    private String money(JSONObject o) {
        java.text.NumberFormat f=java.text.NumberFormat.getCurrencyInstance(new Locale("pt","BR"));
        try{f.setCurrency(Currency.getInstance(o.optString("currency","BRL")));}catch(Exception ignored){}
        return f.format(o.optDouble("amount",0));
    }
    private void row(String key,JSONObject o) {
        LinearLayout box=card();
        String subtitle=status(o.optString("status",""));
        if(key.equals("bills"))subtitle=money(o)+"  ·  "+(o.optBoolean("paid")?"Paga":o.optString("dueDate"));
        if(key.equals("goals"))subtitle=o.optInt("progress")+"% concluído";
        if(key.equals("events"))subtitle=o.optString("timestamp").replace("T"," ").replace("Z","");
        box.addView(text(label(o),17,TEXT,true));
        if(!subtitle.isEmpty()){gap(box,7);box.addView(text(subtitle,13,GREEN,false));}
        String description=plain(o.optString("description",o.optString("notes","")));
        if(!description.isEmpty()&&!key.equals("events")){gap(box,8);TextView t=text(description,14,MUTED,false);t.setMaxLines(2);t.setEllipsize(android.text.TextUtils.TruncateAt.END);box.addView(t);}
        box.setOnClickListener(v->{if(!busy)detail(key,o);});
    }
    private void more() {
        heading("Seu universo","Mais do seu One","Informações e conexões do seu workspace.");
        for(String key:titles.keySet())if(!Arrays.asList("tasks","projects","bills").contains(key)){
            LinearLayout c=card();c.addView(text(titles.get(key)+"  ·  "+count(key),17,TEXT,true));c.setOnClickListener(v->{page=key;render();});
        }
        LinearLayout profile=card();JSONObject u=session.optJSONObject("user");
        profile.addView(text(u.optString("name"),17,TEXT,true));gap(profile,6);profile.addView(text(u.optString("email"),14,MUTED,false));
        gap(content,12);content.addView(button("Sair da conta",false,()->new AlertDialog.Builder(this).setTitle("Sair do Nolvya?").setMessage("Seus dados salvos permanecem no workspace.").setNegativeButton("Cancelar",null).setPositiveButton("Sair",(d,w)->run(()->{JSONObject b=new JSONObject();b.put("csrf",csrf);b.put("action","logout");return api.request("/api/mobile.php",b);},r->{api.clear();authenticated=false;session=new JSONObject();state=new JSONObject();login("");})).show()));
    }
    private boolean canWrite(){return Arrays.asList("owner","admin","member").contains(session.optJSONObject("workspace").optString("role"));}
    private void detail(String key,JSONObject o) {
        LinearLayout box=column();box.setPadding(dp(22),dp(12),dp(22),dp(12));
        String desc=plain(o.optString("description",o.optString("notes",o.optString("content",""))));
        box.addView(text(desc.isEmpty()?"Sem descrição.":desc,16,Color.DKGRAY,false));
        for(String field:new String[]{"status","due","dueDate","priority","progress","currency","amount"})
            if(o.has(field)) {gap(box,10);box.addView(text(fieldLabel(field)+": "+status(o.optString(field)),14,Color.DKGRAY,false));}
        ScrollView scroll=new ScrollView(this);scroll.addView(box);
        AlertDialog.Builder b=new AlertDialog.Builder(this).setTitle(label(o)).setView(scroll).setNegativeButton("Fechar",null);
        if(canWrite()&&Arrays.asList("tasks","projects","bills","goals","ideas").contains(key)) b.setPositiveButton("Editar",(d,w)->edit(key,o));
        if(canWrite()&&(key.equals("tasks")||key.equals("bills"))) b.setNeutralButton(key.equals("tasks")?"Alternar conclusão":"Alternar pagamento",(d,w)->{
            try{JSONObject changed=new JSONObject(o.toString());
                if(key.equals("tasks"))changed.put("status",o.optString("status").equals("Done")?"Planned":"Done");
                else{boolean paid=!o.optBoolean("paid");changed.put("paid",paid);changed.put("paidAt",paid?now():JSONObject.NULL);}
                save(key,changed,null);
            }catch(Exception e){message("Não foi possível alterar o registro.");}
        });
        b.show();
    }
    private String fieldLabel(String f){switch(f){case "status":return "Situação";case "due":case "dueDate":return "Prazo";case "priority":return "Prioridade";case "progress":return "Progresso";case "currency":return "Moeda";case "amount":return "Valor";default:return f;}}
    private Spinner spinner(LinearLayout box,String label,String[] labels,int selected) {
        box.addView(text(label,13,MUTED,true));Spinner s=new Spinner(this);
        ArrayAdapter<String> adapter=new ArrayAdapter<String>(this,android.R.layout.simple_spinner_dropdown_item,labels) { @Override public View getView(int position,View convert,android.view.ViewGroup parent){View v=super.getView(position,convert,parent);((TextView)v).setTextColor(TEXT);return v;} };
        s.setAdapter(adapter);s.setSelection(Math.max(0,selected));box.addView(s,new LinearLayout.LayoutParams(-1,dp(52)));gap(box,12);return s;
    }
    private void edit(String key,JSONObject original) {
        if(!canWrite()) {message("Seu acesso permite somente leitura.");return;}
        LinearLayout box=column();box.setPadding(dp(20),dp(20),dp(20),dp(20));box.setBackgroundColor(BG);
        EditText title=input(box,"Nome",original==null?"":label(original),InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_FLAG_CAP_SENTENCES);
        EditText description=input(box,key.equals("bills")?"Observações":"Descrição",original==null?"":original.optString(key.equals("bills")?"notes":"description",""),InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_FLAG_MULTI_LINE);
        description.setMinLines(3);
        Spinner taskStatus=null,project=null;List<String> projectIds=new ArrayList<>();projectIds.add("");
        if(key.equals("tasks")){
            int selected=0;for(int i=0;i<statusCodes.length;i++)if(original!=null&&statusCodes[i].equals(original.optString("status")))selected=i;
            taskStatus=spinner(box,"Situação",statusLabels,selected);
            List<String> names=new ArrayList<>();names.add("Sem projeto");JSONArray ps=items("projects");int selection=0;
            for(int i=0;i<ps.length();i++){JSONObject p=ps.optJSONObject(i);if(visible(p)){projectIds.add(p.optString("id"));names.add(label(p));if(original!=null&&p.optString("id").equals(original.optString("project")))selection=names.size()-1;}}
            project=spinner(box,"Projeto",names.toArray(new String[0]),selection);
        }
        EditText amount=key.equals("bills")?input(box,"Valor",original==null?"":original.optString("amount"),InputType.TYPE_CLASS_NUMBER|InputType.TYPE_NUMBER_FLAG_DECIMAL):null;
        EditText due=key.equals("bills")?input(box,"Vencimento (AAAA-MM-DD)",original==null?"":original.optString("dueDate"),InputType.TYPE_CLASS_DATETIME|InputType.TYPE_DATETIME_VARIATION_DATE):null;
        EditText goal=key.equals("goals")?input(box,"Progresso de 0 a 100",original==null?"0":original.optString("progress"),InputType.TYPE_CLASS_NUMBER):null;
        final Spinner chosenStatus=taskStatus,chosenProject=project;
        ScrollView scroll=new ScrollView(this);scroll.addView(box);
        AlertDialog dialog=new AlertDialog.Builder(this).setTitle(original==null?"Adicionar registro":"Editar registro").setView(scroll).setNegativeButton("Cancelar",null).setPositiveButton("Salvar",null).create();
        dialog.setOnShowListener(d->dialog.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(v->{
            if(busy)return;
            try{
                String name=title.getText().toString().trim();
                if(name.isEmpty()||name.length()>(key.equals("bills")?100:255)){title.setError("Informe um nome válido.");return;}
                JSONObject entity=original==null?new JSONObject():new JSONObject(original.toString());
                if(original==null){entity.put("id",UUID.randomUUID().toString());entity.put("createdAt",now());entity.put("tags",new JSONArray());entity.put("status","Active");}
                if(key.equals("bills")){
                    double value=Double.parseDouble(amount.getText().toString().replace(",","."));
                    if(!Double.isFinite(value)||value<0)throw new Exception();
                    SimpleDateFormat date=new SimpleDateFormat("yyyy-MM-dd",Locale.US);date.setLenient(false);
                    String when=due.getText().toString();if(!when.matches("\\d{4}-\\d{2}-\\d{2}")||!date.format(date.parse(when)).equals(when)){due.setError("Use uma data válida: AAAA-MM-DD");return;}
                    entity.put("title",name);entity.put("amount",value);entity.put("dueDate",when);entity.put("notes",description.getText().toString());
                    if(original==null){entity.put("currency","BRL");entity.put("recurrence","none");entity.put("paid",false);entity.put("notify",false);entity.put("reminderDays",3);entity.put("reminderTime","09:00");}
                }else{
                    String type=key.equals("tasks")?"task":key.equals("projects")?"project":key.equals("goals")?"goal":"idea";
                    entity.put("type",type);entity.put(entity.has("name")?"name":"title",name);entity.put("description",description.getText().toString());
                    if(key.equals("projects"))entity.put("name",name);
                    if(key.equals("tasks")){entity.put("status",statusCodes[chosenStatus.getSelectedItemPosition()]);entity.put("project",projectIds.get(chosenProject.getSelectedItemPosition()));}
                    if(key.equals("goals")){int n=Integer.parseInt(goal.getText().toString());if(n<0||n>100)throw new Exception();entity.put("progress",n);}
                }
                save(key,entity,dialog);
            }catch(Exception e){message("Confira os valores e as datas do formulário.");}
        }));
        dialog.show();
    }
    private void save(String key,JSONObject entity,AlertDialog dialog)throws Exception {
        JSONObject copy=new JSONObject(state.toString());entity.put("updatedAt",now());
        JSONArray a=copy.optJSONArray(key);if(a==null){a=new JSONArray();copy.put(key,a);}
        boolean found=false;for(int i=0;i<a.length();i++){JSONObject o=a.optJSONObject(i);if(o!=null&&o.optString("id").equals(entity.optString("id"))){a.put(i,entity);found=true;break;}}
        if(!found)a.put(entity);
        JSONObject payload=new JSONObject();payload.put("csrf",csrf);payload.put("version",version);payload.put("state",copy);
        run(()->api.request("/api/save.php",payload),r->{state=copy;version=r.getInt("version");if(dialog!=null)dialog.dismiss();render();Toast.makeText(this,"Salvo no seu workspace",Toast.LENGTH_SHORT).show();});
    }
    private String now(){SimpleDateFormat f=new SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'",Locale.US);f.setTimeZone(TimeZone.getTimeZone("UTC"));return f.format(new Date());}
    private JSONObject seed()throws Exception {
        JSONObject s=new JSONObject();s.put("schemaVersion",3);JSONObject user=new JSONObject();user.put("name",session.optJSONObject("user").optString("name").substring(0,Math.min(60,session.optJSONObject("user").optString("name").length())));s.put("user",user);
        String[] keys={"projects","tasks","goals","files","people","decisions","ideas","organizations","documents","calendar","constellations","relationships","events","flows","bills","recentlyViewed"};
        for(String key:keys)s.put(key,new JSONArray());s.put("insightRegistry",new JSONObject());
        s.put("settings",new JSONObject("{\"theme\":\"Dark\",\"accent\":\"Green\",\"density\":\"Comfortable\",\"language\":\"pt-BR\"}"));
        JSONObject history=new JSONObject();history.put("baselineAt",now());history.put("changes",new JSONArray());JSONObject baseline=new JSONObject();for(String key:keys)baseline.put(key,new JSONArray());history.put("baseline",baseline);s.put("history",history);return s;
    }
    private void message(String s){new AlertDialog.Builder(this).setTitle("Nolvya One").setMessage(s).setPositiveButton("Entendi",null).show();}
    @Override public void onBackPressed(){if(authenticated&&!page.equals("home")){page="home";render();}else super.onBackPressed();}
    @Override protected void onDestroy(){super.onDestroy();worker.shutdown();}
    private class Icon extends View {
        private final int kind,color;private final Paint p=new Paint(3);
        Icon(int kind,int color){super(MainActivity.this);this.kind=kind;this.color=color;}
        @Override protected void onDraw(Canvas canvas){
            super.onDraw(canvas);canvas.save();canvas.scale(getWidth()/24f,getHeight()/24f);p.setColor(color);p.setStyle(Paint.Style.STROKE);p.setStrokeWidth(1.8f);p.setStrokeCap(Paint.Cap.ROUND);p.setStrokeJoin(Paint.Join.ROUND);Path path=new Path();
            switch(kind){
                case 0:path.moveTo(3,11);path.lineTo(12,3);path.lineTo(21,11);path.moveTo(5,10);path.lineTo(5,21);path.lineTo(10,21);path.lineTo(10,15);path.lineTo(14,15);path.lineTo(14,21);path.lineTo(19,21);path.lineTo(19,10);canvas.drawPath(path,p);break;
                case 1:canvas.drawRoundRect(4,3,20,21,3,3,p);path.moveTo(8,12);path.lineTo(11,15);path.lineTo(17,8);canvas.drawPath(path,p);break;
                case 2:path.moveTo(3,6);path.lineTo(10,6);path.lineTo(12,9);path.lineTo(21,9);path.lineTo(21,20);path.lineTo(3,20);path.close();canvas.drawPath(path,p);break;
                case 3:canvas.drawRoundRect(3,5,21,20,3,3,p);canvas.drawLine(3,10,21,10,p);canvas.drawLine(15,15,18,15,p);break;
                case 4:p.setStyle(Paint.Style.FILL);for(int x=6;x<=18;x+=6)canvas.drawCircle(x,12,1.5f,p);break;
                default:p.setStyle(Paint.Style.FILL);path.moveTo(12,1);path.lineTo(15,9);path.lineTo(23,12);path.lineTo(15,15);path.lineTo(12,23);path.lineTo(9,15);path.lineTo(1,12);path.lineTo(9,9);path.close();canvas.drawPath(path,p);
            }canvas.restore();
        }
    }
}
