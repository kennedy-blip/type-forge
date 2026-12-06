package fontkit

import (
	"bytes"
	"testing"
)

func TestManifestIsDeterministicAndSorted(t *testing.T) {
	first:=[]FontFile{{Name:"z.woff2",URL:"/z",SHA256:SHA256([]byte("z"))},{Name:"a.woff2",URL:"/a",SHA256:SHA256([]byte("a"))}}
	second:=[]FontFile{first[1],first[0]}
	a,err:=ManifestJSON(first);if err!=nil{t.Fatal(err)}
	b,err:=ManifestJSON(second);if err!=nil{t.Fatal(err)}
	if !bytes.Equal(a,b){t.Fatalf("manifest is not deterministic: %s != %s",a,b)}
}
func TestUnicodeRangeTablesExist(t *testing.T) { ranges:=UnicodeRanges();for _,key:=range []string{"latin","latin-ext","cyrillic"}{if ranges[key]==""{t.Fatalf("missing %s range",key)}} }
