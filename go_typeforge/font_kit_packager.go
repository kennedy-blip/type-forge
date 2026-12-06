package fontkit

import (
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"sort"
)

type FontFile struct { Name string `json:"name"`; URL string `json:"url"`; SHA256 string `json:"sha256"` }
type Manifest struct { Version int `json:"version"`; Files []FontFile `json:"files"`; UnicodeRanges map[string]string `json:"unicodeRanges"` }

var unicodeRanges = map[string]string{
	"latin": "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD",
	"latin-ext": "U+0100-024F, U+0259, U+1E00-1EFF, U+2020, U+20A0-20AB, U+20AD-20C0, U+2113, U+2C60-2C7F, U+A720-A7FF",
	"cyrillic": "U+0400-045F, U+0490-0491, U+04B0-04B1, U+2116",
}

func UnicodeRanges() map[string]string { result:=make(map[string]string,len(unicodeRanges));for key,value:=range unicodeRanges{result[key]=value};return result }
func SHA256(data []byte) string { sum:=sha256.Sum256(data);return hex.EncodeToString(sum[:]) }
func BuildManifest(files []FontFile) Manifest {
	copyOfFiles:=append([]FontFile(nil),files...)
	sort.Slice(copyOfFiles,func(i,j int)bool{if copyOfFiles[i].Name==copyOfFiles[j].Name{return copyOfFiles[i].URL<copyOfFiles[j].URL};return copyOfFiles[i].Name<copyOfFiles[j].Name})
	return Manifest{Version:1,Files:copyOfFiles,UnicodeRanges:UnicodeRanges()}
}
func ManifestJSON(files []FontFile) ([]byte,error) { return json.Marshal(BuildManifest(files)) }
