const school = db.getSiblingDB('studentDB');
if (!school.getCollectionNames().includes('students')) {
  school.createCollection('students');
}
print(school.getName());
printjson(school.getCollectionNames());
