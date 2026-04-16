/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from "react";
import { analyzeEmail, AnalysisResult } from "./services/geminiService";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { 
  Search, 
  Bell, 
  LayoutDashboard, 
  Ticket, 
  ShieldAlert, 
  Settings, 
  ChevronRight, 
  ArrowUpRight, 
  ArrowDownRight, 
  Clock, 
  CheckCircle2, 
  AlertCircle, 
  User, 
  MapPin, 
  History, 
  Mail, 
  FileText, 
  MoreHorizontal,
  Plus,
  Filter,
  RefreshCw,
  ExternalLink
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

type View = "dashboard" | "tickets" | "exceptions" | "settings";

const EXAMPLE_EMAILS = [
  {
    title: "Ruta OK: Devolución estándar",
    content: "Hola Zalando, soy Juan Pérez. Quiero devolver mi pedido #987654321 porque la camiseta me queda grande. Gracias."
  },
  {
    title: "Excepción 1: Falta ID de pedido",
    content: "Hola, mi nombre es María García. Recibí mis zapatillas pero no son el color que pedí. ¿Cómo puedo cambiarlas?"
  },
  {
    title: "Excepción 2: Imagen/Captura",
    content: "Hola Zalando, adjunto una foto de mi pedido para que veáis el problema. No puedo escribir el número ahora."
  },
  {
    title: "Excepción 3: Múltiples trámites",
    content: "Hola, quiero devolver el pedido #123 y además poner una queja porque el repartidor fue muy grosero."
  },
  {
    title: "Excepción 4: Partner Externo",
    content: "Hola, compré un reloj de la marca PartnerBrand a través de su web (Pedido #555666777) y ha llegado roto. Necesito ayuda."
  },
  {
    title: "Excepción 6: Sospecha de Fraude",
    content: "Hola, quiero devolver 15 pedidos distintos a la vez y que me ingresen el dinero en una cuenta nueva. Mi nombre es X y no tengo los números de pedido a mano."
  }
];

export default function App() {
  const [activeView, setActiveView] = useState<View>("dashboard");
  const [emailContent, setEmailContent] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [processedTickets, setProcessedTickets] = useState<AnalysisResult[]>([]);

  const handleAnalyze = async () => {
    if (!emailContent.trim()) return;
    
    setIsAnalyzing(true);
    setError(null);
    try {
      const data = await analyzeEmail(emailContent);
      setResult(data);
      setProcessedTickets(prev => [data, ...prev]);
    } catch (err) {
      setError("Error al analizar el email. Por favor, inténtalo de nuevo.");
      console.error(err);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const getRouteInfo = (res: AnalysisResult | null) => {
    if (!res) return null;

    const isManual = 
      res.confidenceScore < 85 || 
      res.isPartner || 
      res.isFraudSuspected || 
      res.isImageOnly || 
      res.hasMultipleRequests || 
      res.erpStatus === "maintenance";

    if (isManual) {
      let reason = "Confianza insuficiente.";
      if (res.isPartner) reason = "Partner Externo.";
      if (res.isFraudSuspected) reason = "Sospecha de Fraude.";
      if (res.isImageOnly) reason = "Solo Imagen.";
      if (res.hasMultipleRequests) reason = "Múltiples Trámites.";
      if (res.erpStatus === "maintenance") reason = "ERP en Mantenimiento.";

      return {
        type: "error",
        label: "Triaje Manual",
        color: "text-red-600 bg-red-50 border-red-100",
        icon: <ShieldAlert className="w-3 h-3" />,
        description: reason
      };
    }

    if (res.isMissingCriticalData || !res.orderId || res.orderId.toLowerCase().includes("no proporcionado")) {
      return {
        type: "review",
        label: "Revisión",
        color: "text-amber-600 bg-amber-50 border-amber-100",
        icon: <Clock className="w-3 h-3" />,
        description: "Faltan datos críticos."
      };
    }

    return {
      type: "ok",
      label: "Automatizado",
      color: "text-emerald-600 bg-emerald-50 border-emerald-100",
      icon: <CheckCircle2 className="w-3 h-3" />,
      description: "Listo para CRM."
    };
  };

  const renderDashboard = () => (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col gap-1">
        <span className="text-[10px] font-bold uppercase tracking-widest text-zalando-orange">Inteligencia Operativa</span>
        <h1 className="text-3xl font-bold tracking-tight text-zalando-dark">Resumen Diario</h1>
        <div className="flex gap-2 mt-2">
          <Badge variant="outline" className="bg-white text-[10px] font-medium py-0.5 px-2 border-slate-200">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 mr-1.5" />
            Sistema IA: Activo
          </Badge>
          <Badge variant="outline" className="bg-white text-[10px] font-medium py-0.5 px-2 border-slate-200">
            Actualizado: Ahora mismo
          </Badge>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="border-none shadow-sm overflow-hidden relative group cursor-pointer hover:shadow-md transition-shadow">
          <div className="absolute top-0 left-0 w-1 h-full bg-red-500" />
          <CardContent className="p-6">
            <div className="flex justify-between items-start mb-4">
              <div className="p-2 bg-slate-50 rounded-lg">
                <RefreshCw className="w-5 h-5 text-slate-400" />
              </div>
              <Badge variant="secondary" className="bg-slate-100 text-[10px] text-slate-500 font-semibold">98% CONFIANZA IA</Badge>
            </div>
            <h3 className="text-sm font-semibold text-slate-500 mb-1">Procesamiento de Devoluciones</h3>
            <p className="text-xs text-slate-400 mb-4">Validación automática en curso</p>
            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-bold text-zalando-dark">1.284</span>
              <span className="text-xs font-bold text-emerald-500">+12%</span>
            </div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-sm overflow-hidden relative group cursor-pointer hover:shadow-md transition-shadow">
          <div className="absolute top-0 left-0 w-1 h-full bg-orange-500" />
          <CardContent className="p-6">
            <div className="flex justify-between items-start mb-4">
              <div className="p-2 bg-slate-50 rounded-lg">
                <Mail className="w-5 h-5 text-slate-400" />
              </div>
              <Badge variant="secondary" className="bg-red-50 text-[10px] text-red-500 font-semibold uppercase">Crítico</Badge>
            </div>
            <h3 className="text-sm font-semibold text-slate-500 mb-1">Entregas Fallidas</h3>
            <p className="text-xs text-slate-400 mb-4">Incidencias de transporte</p>
            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-bold text-zalando-dark">42</span>
              <span className="text-xs font-bold text-red-500">Riesgo Alto</span>
            </div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-sm overflow-hidden relative group cursor-pointer hover:shadow-md transition-shadow">
          <div className="absolute top-0 left-0 w-1 h-full bg-indigo-500" />
          <CardContent className="p-6">
            <div className="flex justify-between items-start mb-4">
              <div className="p-2 bg-slate-50 rounded-lg">
                <RefreshCw className="w-5 h-5 text-slate-400" />
              </div>
              <Badge variant="secondary" className="bg-slate-100 text-[10px] text-slate-500 font-semibold uppercase">Estable</Badge>
            </div>
            <h3 className="text-sm font-semibold text-slate-500 mb-1">Cambios de Talla</h3>
            <p className="text-xs text-slate-400 mb-4">Gestión de inventario</p>
            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-bold text-zalando-dark">312</span>
              <span className="text-xs font-bold text-indigo-500">Estable</span>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="border-none shadow-sm">
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-orange-50 rounded-lg">
              <FileText className="w-5 h-5 text-zalando-orange" />
            </div>
            <CardTitle className="text-lg font-bold">Disputas de Facturación</CardTitle>
          </div>
          <Button variant="ghost" size="icon" className="text-slate-400">
            <MoreHorizontal className="w-5 h-5" />
          </Button>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y divide-slate-100">
            {[
              { label: "Reembolsos Pendientes", sub: "Requiere revisión manual", val: 84 },
              { label: "Fallos de Pago", sub: "Errores en pasarela", val: 12 },
              { label: "Errores de Cupón", sub: "Códigos inválidos", val: 215 },
            ].map((item, i) => (
              <div key={i} className="flex items-center justify-between p-6 hover:bg-slate-50/50 transition-colors">
                <div>
                  <h4 className="text-sm font-bold text-zalando-dark">{item.label}</h4>
                  <p className="text-xs text-slate-400">{item.sub}</p>
                </div>
                <span className="text-lg font-bold text-zalando-dark">{item.val}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card className="border-none shadow-sm">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-lg font-bold">Eficiencia Diaria</CardTitle>
            <CardDescription className="text-xs">Rendimiento de respuestas impulsadas por IA</CardDescription>
          </div>
          <Button className="bg-zalando-orange hover:bg-orange-600 text-white font-bold text-xs px-6">
            GENERAR INFORME
          </Button>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            {[
              { label: "TIEMPO MEDIO", val: "1.8m", trend: "↓ 12s vs ayer", trendColor: "text-emerald-500" },
              { label: "RESOLUCIÓN BOT", val: "84%", trend: "↑ 4% vs ayer", trendColor: "text-emerald-500" },
              { label: "PUNTUACIÓN CSAT", val: "4.9", trend: "Objetivo Cumplido", trendColor: "text-emerald-500" },
              { label: "ESCALAMIENTOS", val: "3.2%", trend: "Estable", trendColor: "text-slate-400" },
            ].map((stat, i) => (
              <div key={i} className="bg-slate-50 p-4 rounded-xl">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{stat.label}</span>
                <div className="text-2xl font-bold text-zalando-dark my-1">{stat.val}</div>
                <span className={`text-[10px] font-bold ${stat.trendColor}`}>{stat.trend}</span>
              </div>
            ))}
          </div>
          
          <div className="h-32 flex items-end gap-2 px-2">
            {[40, 60, 45, 55, 70, 85, 95, 90].map((h, i) => (
              <div key={i} className="flex-1 bg-orange-100 rounded-t-sm relative group">
                <div 
                  className="absolute bottom-0 left-0 w-full bg-zalando-orange rounded-t-sm transition-all duration-1000" 
                  style={{ height: `${h}%`, opacity: 0.3 + (h/100) }}
                />
              </div>
            ))}
          </div>
          <p className="text-center text-[10px] font-bold text-slate-300 mt-4 uppercase tracking-widest">Tendencia de volumen de incidencias (7 días)</p>
        </CardContent>
      </Card>
    </div>
  );

  const renderTickets = () => (
    <div className="space-y-8 animate-in slide-in-from-right duration-500">
      <div className="flex flex-col gap-1">
        <span className="text-[10px] font-bold uppercase tracking-widest text-zalando-orange">Cola de Resolución</span>
        <h1 className="text-3xl font-bold tracking-tight text-zalando-dark">Tickets Entrantes</h1>
        <p className="text-sm text-slate-400">Cola priorizada procesada por Inteligencia Editorial. Puntuación de confianza en tiempo real activada.</p>
      </div>

      <div className="flex gap-4">
        <Button variant="outline" className="bg-white border-slate-200 text-xs font-bold gap-2">
          <Filter className="w-3 h-3" /> Todas las Categorías
        </Button>
        <Button variant="outline" className="bg-white border-slate-200 text-xs font-bold gap-2">
          <RefreshCw className="w-3 h-3" /> Cualquier Confianza
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[450px_1fr] gap-8">
        {/* Left: Input Area */}
        <Card className="border-none shadow-sm h-fit sticky top-8">
          <CardHeader>
            <CardTitle className="text-lg font-bold">Nuevo Análisis</CardTitle>
            <CardDescription className="text-xs">Pega el email del cliente para procesarlo con IA</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Textarea 
              placeholder="Escribe o pega el contenido del email aquí..."
              className="min-h-[200px] bg-slate-50 border-slate-100 focus-visible:ring-zalando-orange text-sm"
              value={emailContent}
              onChange={(e) => setEmailContent(e.target.value)}
            />
            <div className="flex flex-wrap gap-2">
              {EXAMPLE_EMAILS.map((ex, i) => (
                <Button 
                  key={i} 
                  variant="ghost" 
                  size="sm" 
                  className="text-[10px] h-7 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold px-3"
                  onClick={() => setEmailContent(ex.content)}
                >
                  {ex.title}
                </Button>
              ))}
            </div>
            <Button 
              className="w-full bg-zalando-orange hover:bg-orange-600 text-white font-bold h-12"
              onClick={handleAnalyze}
              disabled={isAnalyzing || !emailContent.trim()}
            >
              {isAnalyzing ? (
                <div className="flex items-center gap-2">
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  PROCESANDO...
                </div>
              ) : "ANALIZAR CON IA"}
            </Button>
          </CardContent>
        </Card>

        {/* Right: Results / List */}
        <div className="space-y-6">
          {result ? (
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              <Card className="border-none shadow-md overflow-hidden relative">
                <div className={`absolute top-0 left-0 w-1.5 h-full ${getRouteInfo(result)?.type === 'ok' ? 'bg-emerald-500' : getRouteInfo(result)?.type === 'review' ? 'bg-amber-500' : 'bg-red-500'}`} />
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold text-indigo-500 uppercase tracking-wider">INC-48291</span>
                    <span className="text-[10px] font-bold text-slate-300">•</span>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">AHORA MISMO</span>
                  </div>
                  <Badge className={`${getRouteInfo(result)?.color} border text-[10px] font-bold px-2 py-0.5`}>
                    {getRouteInfo(result)?.icon}
                    <span className="ml-1.5 uppercase">{getRouteInfo(result)?.label}</span>
                  </Badge>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div>
                    <h3 className="text-xl font-bold text-zalando-dark mb-2">{result.customerName}</h3>
                    <Badge variant="secondary" className="bg-indigo-50 text-indigo-600 text-[10px] font-bold uppercase px-2">{result.category}</Badge>
                  </div>
                  
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {result.summary}
                  </p>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">ID PEDIDO EXTRAÍDO</span>
                      <div className="text-lg font-bold text-zalando-dark mt-1">{result.orderId || "No detectado"}</div>
                    </div>
                    <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">ESTADO ERP</span>
                      <div className="flex items-center gap-2 mt-1">
                        <div className={`w-2 h-2 rounded-full ${result.erpStatus === 'online' ? 'bg-emerald-500' : 'bg-red-500'}`} />
                        <span className="text-lg font-bold text-zalando-dark uppercase">{result.erpStatus}</span>
                      </div>
                    </div>
                  </div>

                  <div className="bg-orange-50/50 p-6 rounded-2xl border border-orange-100">
                    <div className="flex items-center gap-2 mb-4">
                      <RefreshCw className="w-4 h-4 text-zalando-orange" />
                      <span className="text-[10px] font-bold text-zalando-orange uppercase tracking-widest">INFORME DE INTELIGENCIA IA</span>
                    </div>
                    <p className="text-sm text-slate-700 italic mb-6">
                      "{result.suggestedResponse}"
                    </p>
                    <div className="flex gap-3">
                      <Button className="bg-zalando-orange hover:bg-orange-600 text-white font-bold text-xs px-6 flex-1">
                        PROCESAR ACCIÓN
                      </Button>
                      <Button variant="outline" className="bg-white border-slate-200 text-slate-600 font-bold text-xs px-6 flex-1">
                        REVISAR LÍNEA TEMPORAL
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ) : (
            <div className="flex flex-col items-center justify-center py-20 text-slate-300 space-y-4">
              <Mail className="w-12 h-12 opacity-20" />
              <p className="text-sm font-medium uppercase tracking-widest opacity-50">No hay tickets seleccionados</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  const renderExceptions = () => (
    <div className="space-y-8 animate-in slide-in-from-bottom duration-500">
      <div className="flex flex-col gap-1">
        <span className="text-[10px] font-bold uppercase tracking-widest text-red-500">Cola de Prioridad</span>
        <h1 className="text-3xl font-bold tracking-tight text-zalando-dark">Excepciones y Seguridad</h1>
      </div>

      <div className="flex gap-2 p-1 bg-slate-100 w-fit rounded-lg">
        <Button variant="ghost" className="bg-white shadow-sm text-xs font-bold px-6">Todas las Excepciones</Button>
        <Button variant="ghost" className="text-slate-500 text-xs font-bold px-6">Problemas de Partner</Button>
      </div>

      <Alert className="bg-red-50 border-red-100 p-6 rounded-2xl">
        <div className="flex gap-4">
          <div className="p-3 bg-red-500 rounded-xl h-fit">
            <ShieldAlert className="w-6 h-6 text-white" />
          </div>
          <div className="flex-1">
            <AlertTitle className="text-lg font-bold text-red-700 mb-1">CRÍTICO: Fraude Potencial y Verificación de Identidad Requerida</AlertTitle>
            <AlertDescription className="text-sm text-red-600/80 leading-relaxed mb-4">
              El sistema detectó 14 cambios de dirección de alto riesgo y patrones potenciales de recolección de credenciales. Se requiere intervención manual para evitar el envío de logística no autorizado.
            </AlertDescription>
            <Button className="bg-red-600 hover:bg-red-700 text-white font-bold text-xs px-8">
              REVISAR CENTRO DE SEGURIDAD
            </Button>
          </div>
        </div>
      </Alert>

      <div className="space-y-4">
        {[
          { 
            title: "Carga de Pedido Incompleta: Falta SKU-ID", 
            sub: "El partner 'Nordic Style' envió una actualización de pedido sin mapeo de SKU válido. Automatización detenida.",
            badge: "REVISIÓN MANUAL",
            badgeColor: "bg-slate-100 text-slate-500",
            meta: "Nordic Style • Hace 22m",
            confidence: "42%"
          },
          { 
            title: "Cambio de Dirección Inusual: Tránsito Transfronterizo", 
            sub: "El cliente cambió la dirección de envío de Berlín (DE) a Varsovia (PL) 3 minutos después de realizar un pedido de alto valor.",
            badge: "RIESGO ALTO",
            badgeColor: "bg-red-50 text-red-500",
            meta: "ID Identidad #ID-4421",
            confidence: "RIESGO DETECTADO"
          }
        ].map((ex, i) => (
          <Card key={i} className="border-none shadow-sm overflow-hidden relative">
            <div className={`absolute top-0 left-0 w-1 h-full ${ex.badge === 'RIESGO ALTO' ? 'bg-red-500' : 'bg-slate-300'}`} />
            <CardContent className="p-6">
              <div className="flex justify-between items-start mb-4">
                <div className="flex gap-3 items-center">
                  <Badge className={`${ex.badgeColor} border-none text-[10px] font-bold px-2`}>{ex.badge}</Badge>
                  <span className="text-[10px] font-bold text-slate-300 uppercase tracking-wider">Ticket #EX-99281</span>
                </div>
                <Badge variant="outline" className="text-[10px] font-bold text-slate-400 border-slate-200">CONFIANZA IA: {ex.confidence}</Badge>
              </div>
              <h3 className="text-lg font-bold text-zalando-dark mb-2">{ex.title}</h3>
              <p className="text-sm text-slate-400 mb-6 leading-relaxed">{ex.sub}</p>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                  <span className="flex items-center gap-1.5"><RefreshCw className="w-3 h-3" /> {ex.meta.split(' • ')[0]}</span>
                  <span className="flex items-center gap-1.5"><Clock className="w-3 h-3" /> {ex.meta.split(' • ')[1]}</span>
                </div>
                <Button className="bg-zalando-dark hover:bg-black text-white font-bold text-xs px-8">
                  CORREGIR MAPEO
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col bg-zalando-gray pb-24 lg:pb-0 lg:pl-20">
      {/* Desktop Sidebar Navigation */}
      <nav className="hidden lg:flex fixed left-0 top-0 h-full w-20 bg-white border-r border-slate-100 flex-col items-center py-8 z-50">
        <div className="w-10 h-10 bg-zalando-orange rounded-xl flex items-center justify-center mb-12 shadow-lg shadow-orange-200">
          <span className="text-white font-black text-xl">Z</span>
        </div>
        
        <div className="flex flex-col gap-8">
          {[
            { id: "dashboard", icon: <LayoutDashboard className="w-6 h-6" />, label: "Panel" },
            { id: "tickets", icon: <Ticket className="w-6 h-6" />, label: "Tickets" },
            { id: "exceptions", icon: <ShieldAlert className="w-6 h-6" />, label: "Excepciones" },
            { id: "settings", icon: <Settings className="w-6 h-6" />, label: "Ajustes" },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveView(item.id as View)}
              className={`p-3 rounded-xl transition-all duration-200 group relative ${activeView === item.id ? 'bg-orange-50 text-zalando-orange' : 'text-slate-300 hover:text-slate-500'}`}
            >
              {item.icon}
              <span className="absolute left-full ml-4 px-2 py-1 bg-zalando-dark text-white text-[10px] font-bold rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50 uppercase tracking-widest">
                {item.label}
              </span>
            </button>
          ))}
        </div>

        <div className="mt-auto">
          <div className="w-10 h-10 rounded-full overflow-hidden border-2 border-slate-100 cursor-pointer hover:border-zalando-orange transition-colors">
            <img src="https://api.dicebear.com/7.x/avataaars/svg?seed=Laura" alt="Avatar" />
          </div>
        </div>
      </nav>

      {/* Mobile Bottom Navigation */}
      <nav className="lg:hidden fixed bottom-0 left-0 w-full bg-white border-t border-slate-100 flex justify-around items-center h-20 px-4 z-50">
        {[
          { id: "dashboard", icon: <LayoutDashboard className="w-6 h-6" />, label: "Panel" },
          { id: "tickets", icon: <Ticket className="w-6 h-6" />, label: "Tickets" },
          { id: "exceptions", icon: <ShieldAlert className="w-6 h-6" />, label: "Excepciones" },
          { id: "settings", icon: <Settings className="w-6 h-6" />, label: "Ajustes" },
        ].map((item) => (
          <button
            key={item.id}
            onClick={() => setActiveView(item.id as View)}
            className={`flex flex-col items-center gap-1 transition-colors ${activeView === item.id ? 'text-zalando-orange' : 'text-slate-300'}`}
          >
            {item.icon}
            <span className="text-[10px] font-bold uppercase tracking-tighter">{item.label}</span>
          </button>
        ))}
      </nav>

      {/* Top Header */}
      <header className="h-20 bg-white/80 backdrop-blur-md border-b border-slate-100 px-6 lg:px-12 flex items-center justify-between sticky top-0 z-40">
        <div className="flex items-center gap-4">
          <h2 className="text-xl font-black tracking-tight text-zalando-dark">Monitor de Incidencias</h2>
        </div>
        <div className="flex items-center gap-4">
          <div className="hidden md:flex items-center bg-slate-50 border border-slate-100 rounded-full px-4 py-1.5 gap-2 w-64">
            <Search className="w-4 h-4 text-slate-400" />
            <input type="text" placeholder="Buscar incidencias..." className="bg-transparent border-none outline-none text-xs w-full font-medium" />
          </div>
          <Button variant="ghost" size="icon" className="relative text-slate-400">
            <Bell className="w-5 h-5" />
            <div className="absolute top-2 right-2 w-2 h-2 bg-zalando-orange rounded-full border-2 border-white" />
          </Button>
          <div className="lg:hidden w-8 h-8 rounded-full overflow-hidden border border-slate-100">
            <img src="https://api.dicebear.com/7.x/avataaars/svg?seed=Laura" alt="Avatar" />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 p-6 lg:p-12 max-w-7xl mx-auto w-full">
        <AnimatePresence mode="wait">
          {activeView === "dashboard" && renderDashboard()}
          {activeView === "tickets" && renderTickets()}
          {activeView === "exceptions" && renderExceptions()}
          {activeView === "settings" && (
            <div className="flex flex-col items-center justify-center py-40 text-slate-300">
              <Settings className="w-16 h-16 mb-4 opacity-20" />
              <h2 className="text-xl font-bold uppercase tracking-widest opacity-50">Ajustes del Sistema</h2>
              <p className="text-sm opacity-40 mt-2">Configuración de parámetros de IA y umbrales de seguridad</p>
            </div>
          )}
        </AnimatePresence>
      </main>

      {/* Floating Action Button (Mobile) */}
      <button className="lg:hidden fixed bottom-24 right-6 w-14 h-14 bg-zalando-orange text-white rounded-full shadow-lg shadow-orange-200 flex items-center justify-center z-40">
        <Plus className="w-8 h-8" />
      </button>
    </div>
  );
}
