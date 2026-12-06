package handler

import (
	"encoding/json"
	"net/http"

	fontkit "github.com/kennedy-blip/type-forge/go_typeforge"
)

type profile struct { XHeightRatio float64 `json:"xHeightRatio"`; WidthClass float64 `json:"widthClass"`; Axes []string `json:"axes"` }
type request struct { Action string `json:"action"`; Files []fontkit.FontFile `json:"files"`; A profile `json:"a"`; B profile `json:"b"` }
type response struct { Score int `json:"score"`; Parts map[string]float64 `json:"parts"`; Explanation string `json:"explanation"` }

func writeJSON(w http.ResponseWriter,status int,value any){w.Header().Set("Content-Type","application/json; charset=utf-8");w.Header().Set("Cache-Control","no-store");w.WriteHeader(status);_ = json.NewEncoder(w).Encode(value)}
func Handler(w http.ResponseWriter,r *http.Request){
	if r.Method==http.MethodOptions{w.Header().Set("Allow","GET, POST, OPTIONS");w.WriteHeader(http.StatusNoContent);return}
	if r.Method==http.MethodGet{writeJSON(w,http.StatusOK,map[string]any{"ok":true,"service":"typeforge-metrics","version":1});return}
	if r.Method!=http.MethodPost{writeJSON(w,http.StatusMethodNotAllowed,map[string]string{"error":"Use GET or POST."});return}
	var input request
	decoder:=json.NewDecoder(http.MaxBytesReader(w,r.Body,1<<20));decoder.DisallowUnknownFields()
	if err:=decoder.Decode(&input);err!=nil{writeJSON(w,http.StatusBadRequest,map[string]string{"error":"Invalid JSON request."});return}
	switch input.Action{
	case "manifest": writeJSON(w,http.StatusOK,fontkit.BuildManifest(input.Files))
	case "pair-score": writeJSON(w,http.StatusOK,score(input.A,input.B))
	default: writeJSON(w,http.StatusBadRequest,map[string]string{"error":"Supported actions are manifest and pair-score."})
	}
}
func score(a,b profile)response{
	parts:=map[string]float64{};maxima:=map[string]float64{}
	if a.XHeightRatio>0&&b.XHeightRatio>0{delta:=a.XHeightRatio-b.XHeightRatio;if delta<0{delta=-delta};parts["xHeight"]=40*(1-delta/0.3);if parts["xHeight"]<0{parts["xHeight"]=0};maxima["xHeight"]=40}
	if a.WidthClass>0&&b.WidthClass>0{delta:=a.WidthClass-b.WidthClass;if delta<0{delta=-delta};parts["width"]=30*(1-delta/6);if parts["width"]<0{parts["width"]=0};maxima["width"]=30}
	if a.Axes!=nil&&b.Axes!=nil{set:=map[string]bool{};for _,tag:=range b.Axes{set[tag]=true};overlap:=0;for _,tag:=range a.Axes{if set[tag]{overlap++}};max:=len(a.Axes);if len(b.Axes)>max{max=len(b.Axes)};value:=0.0;if max>0{value=float64(overlap)/float64(max)*30};parts["axes"]=value;maxima["axes"]=30}
	sum,total:=0.0,0.0;for key,value:=range parts{sum+=value;total+=maxima[key]};points:=0;if total>0{points=int(sum/total*100+0.5)}
	return response{Score:points,Parts:parts,Explanation:"Score uses supplied x-height ratio, OS/2 width class and shared variable-axis tags. Glyph-level contrast and personality are not evaluated."}
}
